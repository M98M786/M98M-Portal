# M98M — the rebuild blueprint

Generated from the source on build 20261224-2317. Nothing in Parts B to H is typed by hand.

**Contents** — A. Read first, and the rebuild order · B. Database · C. The clock · D. Engine actions · E. Google side · F. Pages · G. Settings and constants · H. Page-by-page rules · I. Sheet contract


# Part A — Read first

This document is written for whoever has to stand the M98M system up again: a person, or an AI given only this file. Parts B to G are read out of the running source code by the build (`scripts/blueprint.py`), so they are never typed by hand and carry the build stamp at the top. Part A is written by hand. **Where Part A, or any other document in the repository, disagrees with Parts B to G, the code is right.**

## A1. What this document can and cannot give back

| It gives back | It cannot give back |
|---|---|
| Every table and column, every timed job, every action, every page and who may open it, the settings with their starting values, the thresholds, the sheet column names, the money rules | **The data**: orders, books, tasks, decisions, histories. These come from the backups in A8 |
| The names of every key and account needed, and where a new one is made | **The keys themselves.** They are never written here, because the repository is public |
| What each piece of code must do | **The code itself**: about 50,000 lines of engine, 40 Google modules and 90 page files. With the source, the system stands up in a night. With this document alone it is a rebuild from a specification, and that is longer work |

So the overnight rebuild needs three things kept in three places, none of them the portal: **this document, a copy of the source code, and the data backups.** Keep a list of the keys in a password manager.

## A2. The system in one picture

1. **The portal page.** One HTML file built from `src/shell.html` and `frontend/view-*.js`. GitHub Pages serves it at the company address in the `CNAME` file. It holds no data.
2. **The Engine.** One Cloudflare Worker, `engine/worker.js`, with a D1 database (`DB`) and a KV store (`HOT`). It talks to eBay, runs the clock, and answers almost every page.
3. **Two spare doors.** `engine/door.js` (a second Worker) and `engine/gate` (a Cloudflare Pages project) pass requests to the Engine for offices that block its first address. They hold nothing.
4. **The Google side.** One Apps Script project built from `apps-script/*.gs`, published as a web app that runs as its owner. It keeps the staff records, the tasks and the hunting database in the "M98M Portal DB" spreadsheet, and it reads and writes the working sheets of each selling account.
5. **Programs on the office PC.** These make the daily profit books, the account reports, the customer-service drafts and the AliExpress supplier readings. They are separate from this repository. See A7.
6. **Scripts inside each account's own order sheet.** They bring that account's eBay orders into its sheet. They are separate from this repository too. See A7.

How a request travels: the page sends `POST {action, payload}` with the person's session. If the action is on the page's engine list it goes to the Worker, and otherwise to the Google web app. Both answer `{ok, data}` or `{ok:false, error}`. Both look the person's role up again on every call. What the browser says about itself is never believed.

## A3. The rebuild, in order

Do not start a step until the check at the end of the one before it passes.

**Step 1. The source.** Restore the repository from the source copy (`git clone` of the bundle, or unzip it). *Check:* `PYTHONUTF8=1 python scripts/build.py` finishes with no ERROR line.

**Step 2. The database.** Create a D1 database and a KV namespace in Cloudflare. Create the tables in Part B: run `engine/migrations/*.sql` in number order, then create any table marked *recovered* from its column list. The Engine creates most of the remaining tables itself the first time it needs them. *Check:* `SELECT count(*) FROM sqlite_master WHERE type='table'` is close to the number in the heading of Part B.

**Step 3. The Engine.** Create a Worker named `m98m-engine` with `engine/worker.js` as its main module, compatibility date 2024-09-23 and a CPU limit of 300,000 ms. Bind `DB` and `HOT`, then set the values in A4. *Check:* a made-up action answers `unknown action`, and a protected one answers `auth`.

**Step 4. The Google side.** Signed in as the owner, create an Apps Script project, set its time zone to Asia/Karachi, and paste `build/Code.gs` and `apps-script/appsscript.json`. Run `setupDatabase`, which creates the Portal DB spreadsheet with the tabs in Part E. Deploy as a web app that executes as the owner and is open to anyone (the code checks identity itself). Fill the CONNECTIONS tab with one row for each account and sheet kind. *Check:* a made-up action answers `unknown action`.

**Step 5. Join the two.** Put the web app address in the Engine's `AS_URL`. Use one long random value for `SYNC_KEY` in the Engine and `ENGINE_SYNC_KEY` in the Script Properties. Put both addresses in `src/shell.html`. *Check:* running the `alertsPull` job by hand succeeds.

**Step 6. Sign-in.** In Google Cloud, create an OAuth client of the Web type with the portal's address as an allowed origin. Put its ID in the `oauth_client_id` setting. *Check:* the owner can sign in and sees Management's pages.

**Step 7. eBay.** In the eBay developer account, take the app ID, cert ID, dev ID and RuName. In the portal open Account health, then eBay connections, and give consent once for each selling account. *Check:* `orderSync` brings in today's orders for every account.

**Step 8. The data.** Load the backups in A8 before the clock starts, so that no job works on an empty database.

**Step 9. The clock.** Add the cron slots exactly as in `engine/crons.json` (Part C) and the Google triggers in A6. *Check:* after an hour, `sync_state` shows a recent `last_ok` for every hourly job.

**Step 10. The page.** Turn on GitHub Pages for the repository root and point the company address at it. *Check:* `version.txt` on the live address shows the new build stamp.

**Step 11. Prove the money.** Press Validation on Account health. All fifteen checks should pass. Compare one closed day's profit with that day's sheet, to the penny. Only then turn on anything that changes eBay (A5).

## A4. Every key and address the system needs (names only)

| Where it lives | Name | What it is | Where a new one comes from |
|---|---|---|---|
| Engine binding | `DB`, `HOT` | database, fast store | Cloudflare, D1 and KV |
| Engine value | `ALLOWED_ORIGIN` | the portal address allowed to call it | typed by hand |
| Engine value | `AS_URL` | the Google web app address | Apps Script, Deploy |
| Engine value | `OFFICE_IP` | the office connection. When it is set, the office gate is on | the office internet connection |
| Engine secret | `SYNC_KEY` | lets jobs and the Google side call the Engine | make a long random value |
| Engine secret | `EBAY_APP_ID`, `EBAY_CERT_ID`, `EBAY_DEV_ID`, `EBAY_RU_NAME` | the eBay application | developer.ebay.com |
| Engine secret | `TRACKING_KEY` | lets the tracking agent post | make a long random value |
| Engine switch | `ADS_WRITE_LIVE`, `CS_WRITE_LIVE`, `TRACKING_LIVE` | must be exactly `true` for that feature to act on eBay | typed by hand |
| Database, `portal_config` | `automsg_live` and the other switches in Part G | `on` or `off`. The old `AUTOMSG_LIVE` value in Cloudflare no longer decides anything | typed in the portal |
| Database, `accounts`, column `oauth_ref` | one refresh token per selling account | permission to act for that account | eBay consent, Account health |
| Database, `engine_config` | `ebay_sign_key` | the signature eBay's Finances service demands | the Engine makes its own |
| Script Properties | `ENGINE_SYNC_KEY` | the same value as `SYNC_KEY` | copied |
| Script Properties | `ANTHROPIC_API_KEY` | the AI audit and drafting | console.anthropic.com |
| GitHub secret | `CF_API_TOKEN` | lets the guard deploy the Engine | Cloudflare, My Profile, API Tokens |

Accounts the owner must be able to sign in to: GitHub, Cloudflare, the Google account that owns the sheets and the script, Google Cloud, the eBay developer account, each eBay selling account, the domain registrar, and Anthropic.

## A5. How a change goes live

- **Page:** run the build, commit, push to `main`. GitHub Pages publishes in one to three minutes. Every open tab checks for a new version every 4 minutes and reloads itself, but not while somebody has been working in it in the last 10 minutes.
- **Engine:** push `engine/worker.js` and `engine/crons.json` to `main`. The `engine-guard` action uploads them and puts back any other version within 15 minutes. It keeps every binding and secret, and reports a missing one without inventing it.
- **Google side:** paste the new code in the script editor and deploy a **new version**. Timed triggers run the saved code at once. The web app runs only the deployed version.
- **Switches:** features that change eBay start switched off and only record what they would have done. The advertising rules each have their own switch in `portal_config`.

## A6. The Google triggers

These are made by hand in the script editor (Triggers, Add trigger), because making them in code would force a new permission on everything.

| Function | How often |
|---|---|
| `runLossEscalationSweep` | every 5 minutes; also repairs the hunting backup workbook |
| `buildDashboardCache` | every 15 minutes |
| `runMissedCheckpointSweep` | hourly; also carries the AliExpress order-number sweep |
| `runSubmissionEscalationSweep` | hourly |
| `consumeAgentQueue` | hourly |
| `nightlyBackup` | daily, 4 to 5 am Pakistan time; also carries the Engine table backup |
| `generateRecheckRows` | daily, 6 to 7 am Pakistan time |

Three more are made by code and listed in Part E: `pushSheetRowsHot`, `pushOrderBooksMirror` and `booksRefundTick`.

## A7. The parts that are not in this repository

A rebuild from this repository alone will not bring these back. Each needs its own copy kept.

| Part | What it does | Where it lives |
|---|---|---|
| Daily profit books (`m98m-profit`) | builds each account's Sales Analysis day tab and Monthly Sheet from the order sheet and eBay, every morning | the owner's PC |
| Account reports (`m98m-account-report`, and a separate one for Hafiza) | an hourly report for each account | the owner's PC |
| Customer-service drafts (`cs_shadow_live`, inside `m98m-profit`) | reads each eBay inbox and drafts the replies shown on eBay Live Customer Service | the owner's PC |
| Supplier reader (`m98m-supplier-reader`) | reads AliExpress prices and dead links through a real browser, and searches AliExpress by picture for the Hunting page (the page code is served by the Engine at `/hi/js/ali.mjs`) | the owner's PC |
| eBay order sync and Central sync | one script in each account's order sheet and one in its Central sheet | inside each Google Sheet, under Extensions, Apps Script |
| Listing tool, calculator and message servers | separate tools with their own repositories | GitHub, the owner's account |

## A8. The data, and how it comes back

**What is backed up.** Every night the Google side copies the Engine tables on its backup list into four Google spreadsheets, and makes a dated copy of the Portal DB, kept 30 days. Every hunt is also written to the Product Hunting Backup Sheet. Part B marks each table that is on the nightly list.

**What is not backed up.** Every table without that mark. This includes the advertising rules and their history, the customer-service records, Hunting intelligence and the portal's own settings (`portal_config`). The Engine also has code for a second backup into Cloudflare storage, but the storage it needs (`BACKUPS`) is not connected, so that code does nothing.

**What can be fetched again.** eBay will give back recent orders, fees, listings, campaigns, cases and feedback, within the limits it sets on age. The money books can be read again from the Sales Analysis workbooks. Staff decisions, approvals, manual holds, supplier links typed in the portal and customer-service history cannot be fetched from anywhere.

**Restoring.** Export each backup tab as CSV and insert the rows into the table of the same name. The first row holds the column names.

## A9. The money rules

- **eBay's fees** on a sale are its real fees from the Finances service. Until they arrive, the estimate is `(final value fee % × sold + per-order fee + 0.35% × sold) × 1.2`.
- **Order earning** = sold − eBay's fees. General-campaign advertising is already inside those fees.
- **Raw profit** = `0.8 × (order earning − AliExpress cost) − CPC advertising (ex VAT)`. The 0.8 is 20% VAT owed on the sale, less the 20% reclaimed on the cost.
- **Actual profit** = raw profit − returns.
- **All ads including VAT** = `(general + CPC) × 1.2`.
- **In the daily books**, `T = 0.8 × (order earning − cost)` for each account and day. Advertising sits in its own column and is taken off at period level.
- **Known answer to test against:** ABRT, sold at £19.99 with a 10% final value fee, earns **£17.15**.
- **The Hunting page's projected profit** is the order-earning calculator's sum, not the books' rule: `sold − (banded final value fee + per-order fee + 0.35% × sold) × 1.2 − supplier cost − ad cost per order × 1.2`. The category table is held twice, in `frontend/view-calculator.js` and between `HI-CALC-BEGIN` and `HI-CALC-END` in the Engine, and the suite holds the two to the penny. **Known answer:** £29.99 in Home, Furniture & DIY carries **£4.89** of eBay fees.

## A10. The rules nobody may break

1. The portal never ends, removes or archives a pay-per-click ad, and never ends a campaign. Stopped means paused.
2. A person's manual decision stands. No rule turns on an ad that a person turned off.
3. No secret, token, internet address or e-mail address goes into the repository.
4. The server decides who sees what. Profit and personal fields are removed before the answer leaves it.
5. The sheets' column names are matched exactly, misspellings included. Nobody tidies them.
6. All portal decisions are made on UK time. The timetable itself is written in UTC.
7. AliExpress's limits are respected. When it shows a robot check, the reader stops and waits for a person.

## A11. Facts that cost a day each to learn

- eBay's Finances service refuses a request without a digital signature (error 215001). The Engine makes its own key.
- eBay's fee sign comes from the transaction type: a sale adds, a refund takes away.
- Pay-per-sale and pay-per-click figures cannot be asked for in one advertising report (error 35122).
- eBay prints money as `GBP 3.27`. Strip the letters before adding.
- The Post-Order service wants `IAF <token>` as its authorisation, not `Bearer`.
- Times written `2026-01-01T10:00:00Z` do not sort correctly against the database's own `2026-01-01 10:00:00`. Compare like with like.
- Never write a database row that has not changed. The writing allowance is limited.
- Day tabs carry two order-number columns that differ only by a capital letter: `Order number` is eBay's and `Order Number` is AliExpress's. Tell them apart by position.
- A job that can change something on eBay never shares a crowded cron slot. If the slot runs out of time, the change is silently never sent.
- For a listing with options, eBay's Browse `getItem` gives the sold count of ONE option. Ask `get_items_by_item_group` with the listing number and add the options up.
- A seller's whole shop is asked from Browse search with `category_ids=0` and the `sellers:{name}` filter and no words; `q=*` is refused.


# Part B — The database (Cloudflare D1), 203 tables

## `accounts`
```sql
CREATE TABLE IF NOT EXISTS accounts (
  name          TEXT PRIMARY KEY,
  api_enabled   INTEGER DEFAULT 0,
  oauth_ref     TEXT DEFAULT '',      -- eBay refresh token (encrypted at rest by CF)
  couriers_json TEXT DEFAULT ''
);
ALTER TABLE accounts ADD COLUMN app_id  TEXT DEFAULT '';
ALTER TABLE accounts ADD COLUMN cert_id TEXT DEFAULT '';
```
Night copy to Google Sheets: **yes**

## `ad_report_tasks`
```sql
CREATE TABLE IF NOT EXISTS ad_report_tasks (
  account     TEXT NOT NULL,
  task_id     TEXT NOT NULL,
  report_date TEXT DEFAULT '',    -- the UK day the report covers
  status      TEXT DEFAULT '',    -- PENDING → SUCCESS/FAILED → INGESTED
  error       TEXT DEFAULT '',
  created_at  TEXT DEFAULT '',
  PRIMARY KEY (account, task_id)
);
ALTER TABLE ad_report_tasks ADD COLUMN family TEXT DEFAULT 'std';
CREATE INDEX IF NOT EXISTS idx_art_account_status ON ad_report_tasks (account, status, created_at);
CREATE INDEX IF NOT EXISTS idx_art_day_status ON ad_report_tasks (report_date, status);
CREATE INDEX IF NOT EXISTS idx_art_status_created ON ad_report_tasks (status, created_at);
```
Night copy to Google Sheets: **no**

## `ads_daily`
```sql
CREATE TABLE IF NOT EXISTS ads_daily (
  account TEXT NOT NULL, item_id TEXT NOT NULL, date TEXT NOT NULL,
  spend REAL DEFAULT 0, clicks INTEGER DEFAULT 0, sales INTEGER DEFAULT 0, cpq REAL DEFAULT 0,
  PRIMARY KEY (account, item_id, date)
);
ALTER TABLE ads_daily ADD COLUMN cpc_spend REAL DEFAULT 0;
ALTER TABLE ads_daily ADD COLUMN cpc_clicks INTEGER DEFAULT 0;
ALTER TABLE ads_daily ADD COLUMN cpc_sales INTEGER DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_ads_daily_date ON ads_daily (date);
CREATE INDEX IF NOT EXISTS idx_ads_daily_item ON ads_daily (item_id, date);
```
Night copy to Google Sheets: **yes**

## `ads_today`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `account`, `item_id`, `cpc_spend`, `cpc_clicks`, `cpc_sales`, `day`, `updated_at`, `spend`, `clicks`, `sales` · unique on `account, item_id`
Night copy to Google Sheets: **yes**

## `adtool_actions`
```sql
CREATE TABLE IF NOT EXISTS adtool_actions (id INTEGER PRIMARY KEY AUTOINCREMENT, account TEXT, item_id TEXT, type TEXT, note TEXT, by_email TEXT, at TEXT);
```
Night copy to Google Sheets: **no**

## `adtool_ads_daily`
```sql
CREATE TABLE IF NOT EXISTS adtool_ads_daily (account TEXT, item_id TEXT, campaign_id TEXT, day TEXT, family TEXT, spend REAL DEFAULT 0, clicks INTEGER DEFAULT 0, units INTEGER DEFAULT 0, revenue REAL DEFAULT 0, impressions INTEGER DEFAULT 0, pulled_at TEXT, pulls INTEGER DEFAULT 1, PRIMARY KEY (account, item_id, campaign_id, day, family));
CREATE INDEX IF NOT EXISTS idx_adtad_camp_day ON adtool_ads_daily (account, campaign_id, day);
CREATE INDEX IF NOT EXISTS idx_adtad_item_day ON adtool_ads_daily (item_id, day);
```
Night copy to Google Sheets: **no**

## `adtool_ads_daily_vintage`
```sql
CREATE TABLE IF NOT EXISTS adtool_ads_daily_vintage (account TEXT, item_id TEXT, campaign_id TEXT, day TEXT, family TEXT, pulled_at TEXT, spend REAL, clicks INTEGER, units INTEGER, revenue REAL, impressions INTEGER, PRIMARY KEY (account, item_id, campaign_id, day, family, pulled_at));
```
Night copy to Google Sheets: **no**

## `adtool_ads_intraday`
```sql
CREATE TABLE IF NOT EXISTS adtool_ads_intraday (account TEXT NOT NULL, item_id TEXT NOT NULL, family TEXT NOT NULL, report_day TEXT NOT NULL, sampled_at TEXT NOT NULL, cum_spend REAL DEFAULT 0, cum_clicks INTEGER DEFAULT 0, cum_units INTEGER DEFAULT 0, cum_revenue REAL DEFAULT 0, cum_impressions INTEGER DEFAULT 0, task_id TEXT DEFAULT '', correction INTEGER DEFAULT 0, PRIMARY KEY (account, item_id, family, report_day, sampled_at));
CREATE INDEX IF NOT EXISTS idx_adti_day ON adtool_ads_intraday (report_day, account, item_id);
```
Night copy to Google Sheets: **no**

## `adtool_alert_rules`
```sql
CREATE TABLE IF NOT EXISTS adtool_alert_rules (rule_id TEXT PRIMARY KEY, enabled INTEGER DEFAULT 1, set_by TEXT DEFAULT '', set_at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `adtool_alerts`
```sql
CREATE TABLE IF NOT EXISTS adtool_alerts (alert_id TEXT PRIMARY KEY, rule_id TEXT, severity TEXT, account TEXT DEFAULT '', item_id TEXT DEFAULT '', campaign_id TEXT DEFAULT '', fired_at TEXT, last_seen_at TEXT, cleared_at TEXT DEFAULT '', acknowledged_by TEXT DEFAULT '', acknowledged_at TEXT DEFAULT '', snoozed_until TEXT DEFAULT '', payload_json TEXT DEFAULT '{}');
CREATE INDEX IF NOT EXISTS idx_adta_open ON adtool_alerts (cleared_at, severity);
```
Night copy to Google Sheets: **no**

## `adtool_analyst_calls`
```sql
CREATE TABLE IF NOT EXISTS adtool_analyst_calls (day TEXT, scope TEXT, scope_id TEXT, tokens_in INTEGER, tokens_out INTEGER, model TEXT, at TEXT, PRIMARY KEY (day, scope, scope_id));
```
Night copy to Google Sheets: **no**

## `adtool_apply_log`
```sql
CREATE TABLE IF NOT EXISTS adtool_apply_log (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT, account TEXT, item_id TEXT DEFAULT '', campaign_id TEXT DEFAULT '', decision_id TEXT DEFAULT '', op TEXT, payload_json TEXT, mode TEXT, http_status INTEGER, response TEXT DEFAULT '', undo_json TEXT DEFAULT '', undone_at TEXT DEFAULT '', at TEXT);
CREATE INDEX IF NOT EXISTS idx_adtap_day ON adtool_apply_log (day, account);
CREATE INDEX IF NOT EXISTS idx_adtap_item ON adtool_apply_log (item_id, campaign_id);
CREATE INDEX IF NOT EXISTS idx_adtap_dec ON adtool_apply_log (decision_id, day);
```
Night copy to Google Sheets: **no**

## `adtool_campaign_ad_events`
```sql
CREATE TABLE IF NOT EXISTS adtool_campaign_ad_events (id INTEGER PRIMARY KEY AUTOINCREMENT, account TEXT, campaign_id TEXT, item_id TEXT, from_status TEXT DEFAULT '', to_status TEXT DEFAULT '', seen_at TEXT, source TEXT DEFAULT 'sync');
CREATE INDEX IF NOT EXISTS idx_adtcae_item ON adtool_campaign_ad_events (item_id, seen_at);
CREATE INDEX IF NOT EXISTS idx_adtcae_camp ON adtool_campaign_ad_events (account, campaign_id, seen_at);
CREATE INDEX IF NOT EXISTS idx_adtcae_seen ON adtool_campaign_ad_events (seen_at);
```
Night copy to Google Sheets: **no**

## `adtool_campaign_archive`
```sql
CREATE TABLE IF NOT EXISTS adtool_campaign_archive (account TEXT, campaign_id TEXT, name TEXT DEFAULT '', status_last TEXT DEFAULT '', funding TEXT DEFAULT '', budget TEXT DEFAULT '', gone_at TEXT, PRIMARY KEY (account, campaign_id));
```
Night copy to Google Sheets: **no**

## `adtool_cap_days`
```sql
CREATE TABLE IF NOT EXISTS adtool_cap_days (item_id TEXT, day TEXT, cap_hour INTEGER, budget REAL, PRIMARY KEY (item_id, day));
```
Night copy to Google Sheets: **no**

## `adtool_carry`
```sql
CREATE TABLE IF NOT EXISTS adtool_carry (rule_id TEXT, run_day TEXT, selected INTEGER, tested INTEGER, rate INTEGER, base_rate INTEGER, trusted INTEGER, spend REAL, window_json TEXT DEFAULT '', PRIMARY KEY (rule_id, run_day));
```
Night copy to Google Sheets: **no**

## `adtool_cpc_blacklist`
```sql
CREATE TABLE IF NOT EXISTS adtool_cpc_blacklist (item_id TEXT PRIMARY KEY, account TEXT DEFAULT '', added_by TEXT DEFAULT '', added_at TEXT, note TEXT DEFAULT '', removed_by TEXT DEFAULT '', removed_at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `adtool_decisions`
```sql
CREATE TABLE IF NOT EXISTS adtool_decisions (decision_id TEXT PRIMARY KEY, day TEXT, batch TEXT DEFAULT 'morning', account TEXT, item_id TEXT, decision TEXT, rules_json TEXT DEFAULT '[]', inputs_json TEXT DEFAULT '{}', expected_value REAL, confidence TEXT, why TEXT DEFAULT '', action TEXT DEFAULT '', mode TEXT DEFAULT 'shadow', applied_at TEXT DEFAULT '', applied_by TEXT DEFAULT '', api_result_json TEXT DEFAULT '', undo_json TEXT DEFAULT '', undone_at TEXT DEFAULT '', outcome_day TEXT DEFAULT '', outcome_ad_profit REAL, outcome_score INTEGER);
ALTER TABLE adtool_decisions ADD COLUMN outcome_actual_profit REAL;
ALTER TABLE adtool_decisions ADD COLUMN outcome_score_adprofit INTEGER;
ALTER TABLE adtool_decisions ADD COLUMN outcome_provisional INTEGER DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_adtd_day ON adtool_decisions (day, decision);
CREATE INDEX IF NOT EXISTS idx_adtd_item ON adtool_decisions (item_id, day);
```
Night copy to Google Sheets: **no**

## `adtool_descriptors`
```sql
CREATE TABLE IF NOT EXISTS adtool_descriptors (item_id TEXT NOT NULL, day TEXT NOT NULL, json TEXT, PRIMARY KEY (item_id, day));
```
Night copy to Google Sheets: **no**

## `adtool_fixture`
```sql
CREATE TABLE IF NOT EXISTS adtool_fixture (kind TEXT NOT NULL, k1 TEXT NOT NULL, k2 TEXT NOT NULL DEFAULT '', spend REAL DEFAULT 0, clicks INTEGER DEFAULT 0, units INTEGER DEFAULT 0, revenue REAL DEFAULT 0, profit REAL, margin REAL, extra TEXT DEFAULT '', PRIMARY KEY (kind, k1, k2));
```
Night copy to Google Sheets: **no**

## `adtool_forecast`
```sql
CREATE TABLE IF NOT EXISTS adtool_forecast (account TEXT, item_id TEXT NOT NULL, made_day TEXT NOT NULL, target_day TEXT NOT NULL, model TEXT, units_mean REAL, units_lo REAL, units_hi REAL, revenue_mean REAL, spend_mean REAL, ad_profit_mean REAL, PRIMARY KEY (item_id, made_day, target_day));
CREATE INDEX IF NOT EXISTS idx_adtf_made ON adtool_forecast (made_day, target_day);
```
Night copy to Google Sheets: **no**

## `adtool_intraday_latest`
```sql
CREATE TABLE IF NOT EXISTS adtool_intraday_latest (account TEXT NOT NULL, item_id TEXT NOT NULL, family TEXT NOT NULL, report_day TEXT NOT NULL, sampled_at TEXT, cum_spend REAL DEFAULT 0, cum_clicks INTEGER DEFAULT 0, cum_units INTEGER DEFAULT 0, cum_revenue REAL DEFAULT 0, cum_impressions INTEGER DEFAULT 0, PRIMARY KEY (account, item_id, family));
```
Night copy to Google Sheets: **no**

## `adtool_intraday_ticks`
```sql
CREATE TABLE IF NOT EXISTS adtool_intraday_ticks (account TEXT NOT NULL, family TEXT NOT NULL, report_day TEXT NOT NULL, sampled_at TEXT NOT NULL, task_id TEXT DEFAULT '', kicked_at TEXT DEFAULT '', rows_total INTEGER DEFAULT 0, rows_changed INTEGER DEFAULT 0, rows_corrected INTEGER DEFAULT 0, source TEXT DEFAULT 'api', PRIMARY KEY (account, family, report_day, sampled_at));
CREATE INDEX IF NOT EXISTS idx_adt_ticks_sampled ON adtool_intraday_ticks (sampled_at);
```
Night copy to Google Sheets: **no**

## `adtool_jobs`
```sql
CREATE TABLE IF NOT EXISTS adtool_jobs (job TEXT NOT NULL, started_at TEXT NOT NULL, finished_at TEXT, rows_written INTEGER DEFAULT 0, status TEXT DEFAULT '', note TEXT DEFAULT '', PRIMARY KEY (job, started_at));
CREATE INDEX IF NOT EXISTS idx_adtjobs_fin ON adtool_jobs (job, finished_at);
```
Night copy to Google Sheets: **no**

## `adtool_kw_steps`
```sql
CREATE TABLE IF NOT EXISTS adtool_kw_steps (account TEXT NOT NULL, campaign_id TEXT NOT NULL, keyword_id TEXT NOT NULL DEFAULT '', item_id TEXT DEFAULT '', last_at TEXT DEFAULT '', from_bid REAL, to_bid REAL, steps INTEGER DEFAULT 0, PRIMARY KEY (account, campaign_id, keyword_id));
```
Night copy to Google Sheets: **no**

## `adtool_kw_week`
```sql
CREATE TABLE IF NOT EXISTS adtool_kw_week (account TEXT NOT NULL, campaign_id TEXT NOT NULL, keyword_id TEXT NOT NULL, ad_group_id TEXT DEFAULT '', keyword TEXT DEFAULT '', match_type TEXT DEFAULT '', bid REAL, status TEXT DEFAULT '', clicks INTEGER DEFAULT 0, impressions INTEGER DEFAULT 0, sales INTEGER DEFAULT 0, spend REAL DEFAULT 0, revenue REAL DEFAULT 0, window_from TEXT DEFAULT '', window_to TEXT DEFAULT '', pulled_at TEXT DEFAULT '', PRIMARY KEY (account, campaign_id, keyword_id));
```
Night copy to Google Sheets: **no**

## `adtool_listing_day`
```sql
CREATE TABLE IF NOT EXISTS adtool_listing_day (account TEXT NOT NULL, item_id TEXT NOT NULL, day TEXT NOT NULL, weekday INTEGER, dom INTEGER, orders INTEGER DEFAULT 0, units INTEGER DEFAULT 0, revenue REAL DEFAULT 0, actual_profit REAL, pending_cost_orders INTEGER DEFAULT 0, refunds REAL DEFAULT 0, impressions INTEGER, clicks INTEGER DEFAULT 0, spend REAL DEFAULT 0, cpc_spend REAL DEFAULT 0, attr_units INTEGER DEFAULT 0, attr_revenue REAL DEFAULT 0, roas REAL, ad_profit REAL, budget_capped INTEGER DEFAULT 0, ad_active_campaigns INTEGER DEFAULT 0, ad_paused_campaigns INTEGER DEFAULT 0, PRIMARY KEY (account, item_id, day));
ALTER TABLE adtool_listing_day ADD COLUMN pending_fee_orders INTEGER;
CREATE INDEX IF NOT EXISTS idx_adtld_day ON adtool_listing_day (day, account);
CREATE INDEX IF NOT EXISTS idx_adtld_item ON adtool_listing_day (item_id, day);
```
Night copy to Google Sheets: **no**

## `adtool_listing_hour`
```sql
CREATE TABLE IF NOT EXISTS adtool_listing_hour (account TEXT NOT NULL, item_id TEXT NOT NULL, day TEXT NOT NULL, hour INTEGER NOT NULL, orders INTEGER DEFAULT 0, units INTEGER DEFAULT 0, revenue REAL DEFAULT 0, attr_units_cps INTEGER, impressions_s INTEGER DEFAULT 0, clicks_s INTEGER DEFAULT 0, spend_s REAL DEFAULT 0, attr_units_s INTEGER DEFAULT 0, impressions_r INTEGER, clicks_r INTEGER, spend_r REAL, attr_units_r INTEGER, samples INTEGER DEFAULT 0, hourly_status TEXT DEFAULT 'none', cap_hour INTEGER, PRIMARY KEY (account, item_id, day, hour));
ALTER TABLE adtool_listing_hour ADD COLUMN carry_spend REAL;
ALTER TABLE adtool_listing_hour ADD COLUMN computed_at TEXT;
CREATE INDEX IF NOT EXISTS idx_adtlh_item ON adtool_listing_hour (item_id, day);
CREATE INDEX IF NOT EXISTS idx_adtlh_day ON adtool_listing_hour (day);
```
Night copy to Google Sheets: **no**

## `adtool_listing_month`
```sql
CREATE TABLE IF NOT EXISTS adtool_listing_month (account TEXT NOT NULL, item_id TEXT NOT NULL, month TEXT NOT NULL, days INTEGER DEFAULT 0, orders INTEGER DEFAULT 0, units INTEGER DEFAULT 0, revenue REAL DEFAULT 0, actual_profit REAL, clicks INTEGER DEFAULT 0, spend REAL DEFAULT 0, attr_units INTEGER DEFAULT 0, attr_revenue REAL DEFAULT 0, ad_profit REAL, pending_cost_orders INTEGER, pending_fee_orders INTEGER, PRIMARY KEY (account, item_id, month));
```
Night copy to Google Sheets: **no**

## `adtool_listing_slot`
```sql
CREATE TABLE IF NOT EXISTS adtool_listing_slot (account TEXT NOT NULL, item_id TEXT NOT NULL, day TEXT NOT NULL, slot INTEGER NOT NULL, orders INTEGER DEFAULT 0, units INTEGER DEFAULT 0, revenue REAL DEFAULT 0, PRIMARY KEY (account, item_id, day, slot));
CREATE INDEX IF NOT EXISTS idx_adtls_item_day ON adtool_listing_slot (item_id, day);
```
Night copy to Google Sheets: **no**

## `adtool_listing_today`
```sql
CREATE TABLE IF NOT EXISTS adtool_listing_today (account TEXT NOT NULL, item_id TEXT NOT NULL, report_day TEXT, uk_day TEXT, spend REAL, cpc_spend REAL, clicks INTEGER, impressions INTEGER, attr_units INTEGER, attr_revenue REAL, orders INTEGER DEFAULT 0, units INTEGER DEFAULT 0, revenue REAL DEFAULT 0, raw_priced_sum REAL DEFAULT 0, refunds REAL DEFAULT 0, pending_cost_orders INTEGER DEFAULT 0, pending_fee_orders INTEGER DEFAULT 0, actual_profit REAL, sampled_at TEXT, orders_at TEXT, unpriced_orders INTEGER, PRIMARY KEY (account, item_id));
CREATE INDEX IF NOT EXISTS idx_adtlt_item ON adtool_listing_today (item_id);
```
Night copy to Google Sheets: **no**

## `adtool_listing_video`
```sql
CREATE TABLE IF NOT EXISTS adtool_listing_video (account TEXT NOT NULL, item_id TEXT NOT NULL, video_ids_json TEXT, video_count INTEGER DEFAULT 0, video_added_on TEXT, video_gone_on TEXT, date_source TEXT, source TEXT, thumb_url TEXT, first_seen TEXT, checked_at TEXT, date_checked_at TEXT, note TEXT, PRIMARY KEY (account, item_id));
CREATE INDEX IF NOT EXISTS idx_adtlv_checked ON adtool_listing_video (checked_at);
CREATE INDEX IF NOT EXISTS idx_adtlv_item ON adtool_listing_video (item_id);
```
Night copy to Google Sheets: **no**

## `adtool_listing_week`
```sql
CREATE TABLE IF NOT EXISTS adtool_listing_week (account TEXT NOT NULL, item_id TEXT NOT NULL, iso_week TEXT NOT NULL, days INTEGER DEFAULT 0, orders INTEGER DEFAULT 0, units INTEGER DEFAULT 0, revenue REAL DEFAULT 0, actual_profit REAL, clicks INTEGER DEFAULT 0, spend REAL DEFAULT 0, attr_units INTEGER DEFAULT 0, attr_revenue REAL DEFAULT 0, ad_profit REAL, pending_cost_orders INTEGER, pending_fee_orders INTEGER, PRIMARY KEY (account, item_id, iso_week));
CREATE INDEX IF NOT EXISTS idx_adtlw_item ON adtool_listing_week (item_id, iso_week);
```
Night copy to Google Sheets: **no**

## `adtool_listings`
```sql
CREATE TABLE IF NOT EXISTS adtool_listings (item_id TEXT PRIMARY KEY, account TEXT, title TEXT DEFAULT '', ebay_category_id TEXT DEFAULT '', ebay_category_path TEXT DEFAULT '', m98m_category TEXT DEFAULT '', category_source TEXT DEFAULT 'rule', is_case INTEGER DEFAULT 0, case_type TEXT DEFAULT '', case_type_source TEXT DEFAULT 'rule', price REAL DEFAULT 0, margin_before_ads REAL, margin_source TEXT DEFAULT '', breakeven_roas REAL, start_time TEXT DEFAULT '', quantity INTEGER DEFAULT 0, status TEXT DEFAULT '', first_ad_day TEXT DEFAULT '', first_order_day TEXT DEFAULT '', last_ad_day TEXT DEFAULT '', campaigns_json TEXT DEFAULT '[]', synced_at TEXT);
```
Night copy to Google Sheets: **no**

## `adtool_lr_items`
```sql
CREATE TABLE IF NOT EXISTS adtool_lr_items (list_id TEXT NOT NULL, item_id TEXT NOT NULL, part TEXT DEFAULT 'old', account TEXT DEFAULT '', ask TEXT DEFAULT '', given_at TEXT DEFAULT '', given_day TEXT DEFAULT '', outcome TEXT DEFAULT 'pending', what TEXT DEFAULT '', revised_at TEXT DEFAULT '', revised_day TEXT DEFAULT '', title_before TEXT DEFAULT '', title_after TEXT DEFAULT '', rest_until TEXT DEFAULT '', reason TEXT DEFAULT '', campaign_action TEXT DEFAULT '', campaign_id TEXT DEFAULT '', keywords INTEGER DEFAULT 0, negatives INTEGER DEFAULT 0, ads_removed INTEGER DEFAULT 0, review_due TEXT DEFAULT '', note TEXT DEFAULT '', agent TEXT DEFAULT '', fp TEXT DEFAULT '', updated_at TEXT, PRIMARY KEY (list_id, item_id));
CREATE INDEX IF NOT EXISTS idx_adtlr_item ON adtool_lr_items (item_id, revised_at);
CREATE INDEX IF NOT EXISTS idx_adtlr_day ON adtool_lr_items (revised_day);
```
Night copy to Google Sheets: **no**

## `adtool_lr_lists`
```sql
CREATE TABLE IF NOT EXISTS adtool_lr_lists (list_id TEXT PRIMARY KEY, part TEXT DEFAULT 'old', given_at TEXT DEFAULT '', given_day TEXT DEFAULT '', title TEXT DEFAULT '', asked TEXT DEFAULT '', accounts TEXT DEFAULT '', items_given INTEGER DEFAULT 0, status TEXT DEFAULT 'open', page_url TEXT DEFAULT '', note TEXT DEFAULT '', agent TEXT DEFAULT '', fp TEXT DEFAULT '', created_at TEXT, updated_at TEXT);
```
Night copy to Google Sheets: **no**

## `adtool_model_scores`
```sql
CREATE TABLE IF NOT EXISTS adtool_model_scores (item_id TEXT NOT NULL, scored_day TEXT NOT NULL, model TEXT NOT NULL, mase REAL, coverage80 REAL, chosen INTEGER DEFAULT 0, params_json TEXT DEFAULT '', PRIMARY KEY (item_id, scored_day, model));
CREATE INDEX IF NOT EXISTS idx_adtms_day ON adtool_model_scores (scored_day, chosen);
```
Night copy to Google Sheets: **no**

## `adtool_narratives`
```sql
CREATE TABLE IF NOT EXISTS adtool_narratives (scope TEXT, scope_id TEXT, day TEXT, text TEXT, inputs_json TEXT, model TEXT DEFAULT 'template', validated INTEGER DEFAULT 1, unsourced_json TEXT DEFAULT '[]', made_at TEXT, PRIMARY KEY (scope, scope_id, day));
```
Night copy to Google Sheets: **no**

## `adtool_neg_ack`
```sql
CREATE TABLE IF NOT EXISTS adtool_neg_ack (day TEXT NOT NULL, item_id TEXT NOT NULL, account TEXT, email TEXT, note TEXT, at TEXT, PRIMARY KEY (day, item_id));
```
Night copy to Google Sheets: **no**

## `adtool_number_register`
```sql
CREATE TABLE IF NOT EXISTS adtool_number_register (metric_id TEXT PRIMARY KEY, name TEXT, formula TEXT, source_tables TEXT, recompute TEXT, recheck TEXT, owner TEXT DEFAULT 'adtool', phase INTEGER DEFAULT 1, added_at TEXT);
```
Night copy to Google Sheets: **no**

## `adtool_orders`
```sql
CREATE TABLE IF NOT EXISTS adtool_orders (account TEXT NOT NULL, order_id TEXT NOT NULL, item_id TEXT DEFAULT '', created_utc TEXT, created_local TEXT, local_date TEXT, local_hour INTEGER, slot INTEGER, weekday INTEGER, qty INTEGER DEFAULT 1, sale_price REAL DEFAULT 0, status TEXT DEFAULT '', refunded REAL DEFAULT 0, ali_cost REAL DEFAULT 0, ebay_fees REAL DEFAULT 0, order_earning REAL DEFAULT 0, vat_ex_ads REAL DEFAULT 0, raw_ex_ads REAL DEFAULT 0, cost_pending INTEGER DEFAULT 0, ad_attributed INTEGER, updated_at TEXT, PRIMARY KEY (account, order_id));
CREATE INDEX IF NOT EXISTS idx_adto_item_day ON adtool_orders (item_id, local_date);
CREATE INDEX IF NOT EXISTS idx_adto_day ON adtool_orders (local_date, account);
```
Night copy to Google Sheets: **no**

## `adtool_overrides`
```sql
CREATE TABLE IF NOT EXISTS adtool_overrides (item_id TEXT PRIMARY KEY, account TEXT, m98m_category TEXT DEFAULT '', case_type TEXT DEFAULT '', set_by TEXT, set_at TEXT);
```
Night copy to Google Sheets: **no**

## `adtool_peak_items`
```sql
CREATE TABLE IF NOT EXISTS adtool_peak_items (account TEXT, item_id TEXT PRIMARY KEY, hours TEXT DEFAULT '', note TEXT DEFAULT '', added_by TEXT, added_at TEXT, removed_by TEXT DEFAULT '', removed_at TEXT DEFAULT '');
ALTER TABLE adtool_peak_items ADD COLUMN auto INTEGER DEFAULT 0;
ALTER TABLE adtool_peak_items ADD COLUMN campaign_id TEXT DEFAULT '';
ALTER TABLE adtool_peak_items ADD COLUMN hold TEXT DEFAULT 'auto';
CREATE INDEX IF NOT EXISTS idx_adtpeak_open ON adtool_peak_items (removed_at, account);
```
Night copy to Google Sheets: **no**

## `adtool_peak_own_campaigns`
```sql
CREATE TABLE IF NOT EXISTS adtool_peak_own_campaigns (item_id TEXT PRIMARY KEY, account TEXT DEFAULT '', campaign_id TEXT DEFAULT '', campaign_name TEXT DEFAULT '', budget TEXT DEFAULT '', step TEXT DEFAULT '', http_status INTEGER DEFAULT 0, response TEXT DEFAULT '', created_by TEXT DEFAULT '', created_at TEXT, updated_at TEXT);
```
Night copy to Google Sheets: **no**

## `adtool_peak_rerun`
```sql
CREATE TABLE IF NOT EXISTS adtool_peak_rerun (account TEXT DEFAULT '', item_id TEXT NOT NULL, band TEXT DEFAULT '', decided_by TEXT DEFAULT '', decided_at TEXT NOT NULL, run_day TEXT DEFAULT '', strikes INTEGER DEFAULT 0, note TEXT DEFAULT '', PRIMARY KEY (item_id, decided_at));
```
Night copy to Google Sheets: **no**

## `adtool_peak_rerun_sent`
```sql
CREATE TABLE IF NOT EXISTS adtool_peak_rerun_sent (item_id TEXT NOT NULL, day TEXT NOT NULL, at TEXT, mode TEXT DEFAULT '', http_status INTEGER DEFAULT 0, PRIMARY KEY (item_id, day));
```
Night copy to Google Sheets: **no**

## `adtool_peak_schedule`
```sql
CREATE TABLE IF NOT EXISTS adtool_peak_schedule (account TEXT, item_id TEXT NOT NULL, day TEXT NOT NULL, states_json TEXT, source TEXT, reasons_json TEXT, dead_json TEXT, profile_days INTEGER, computed_at TEXT, PRIMARY KEY (account, item_id, day));
CREATE INDEX IF NOT EXISTS idx_adtpksch_day ON adtool_peak_schedule (day, item_id);
```
Night copy to Google Sheets: **no**

## `adtool_peak_stops`
```sql
CREATE TABLE IF NOT EXISTS adtool_peak_stops (account TEXT NOT NULL, item_id TEXT NOT NULL, day TEXT NOT NULL, at TEXT, spend REAL, orders INTEGER, threshold REAL, sent INTEGER DEFAULT 0, http_status INTEGER DEFAULT 0, mode TEXT DEFAULT '', campaign_id TEXT DEFAULT '', reason TEXT DEFAULT '', PRIMARY KEY (account, item_id, day));
ALTER TABLE adtool_peak_stops ADD COLUMN band TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_adtpkstop_day ON adtool_peak_stops (day, item_id);
```
Night copy to Google Sheets: **no**

## `adtool_ppc_events`
```sql
CREATE TABLE IF NOT EXISTS adtool_ppc_events (id INTEGER PRIMARY KEY AUTOINCREMENT, item_id TEXT NOT NULL, account TEXT DEFAULT '', at TEXT NOT NULL, day TEXT NOT NULL, session TEXT DEFAULT '', rule TEXT DEFAULT '', event TEXT NOT NULL, reason TEXT DEFAULT '', detail_json TEXT DEFAULT '', campaign_id TEXT DEFAULT '', sent INTEGER DEFAULT 0, http_status INTEGER DEFAULT 0, mode TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_adtppc_ev_item ON adtool_ppc_events (item_id, at);
CREATE INDEX IF NOT EXISTS idx_adtppc_ev_day ON adtool_ppc_events (day, event);
```
Night copy to Google Sheets: **no**

## `adtool_ppc_items`
```sql
CREATE TABLE IF NOT EXISTS adtool_ppc_items (item_id TEXT PRIMARY KEY, account TEXT NOT NULL, stage TEXT NOT NULL DEFAULT '', stage_since TEXT DEFAULT '', stage_reason TEXT DEFAULT '', live_day TEXT DEFAULT '', day1_at TEXT DEFAULT '', rev1_due TEXT DEFAULT '', rev2_due TEXT DEFAULT '', stage_started TEXT DEFAULT '', stage_budget REAL, exempt_rev1 INTEGER DEFAULT 0, exempt_rev2 INTEGER DEFAULT 0, morning_test_from TEXT DEFAULT '', transition_from TEXT DEFAULT '', own_campaign_id TEXT DEFAULT '', sqr_campaign_id TEXT DEFAULT '', note TEXT DEFAULT '', created_at TEXT, updated_at TEXT);
CREATE INDEX IF NOT EXISTS idx_adtppc_stage ON adtool_ppc_items (stage, account);
```
Night copy to Google Sheets: **no**

## `adtool_ppc_night`
```sql
CREATE TABLE IF NOT EXISTS adtool_ppc_night (night TEXT NOT NULL, item_id TEXT NOT NULL, account TEXT DEFAULT '', campaign_id TEXT NOT NULL, ad_group TEXT DEFAULT '', status_before TEXT DEFAULT '', allday INTEGER DEFAULT 0, paused INTEGER DEFAULT 0, pause_http INTEGER DEFAULT 0, restored INTEGER DEFAULT 0, restore_http INTEGER DEFAULT 0, verified TEXT DEFAULT '', roas3 REAL, spend3 REAL, reason TEXT DEFAULT '', PRIMARY KEY (night, item_id, campaign_id));
CREATE INDEX IF NOT EXISTS idx_adtppc_night_item ON adtool_ppc_night (item_id, night);
CREATE INDEX IF NOT EXISTS idx_adtppc_night_open ON adtool_ppc_night (night);
```
Night copy to Google Sheets: **no**

## `adtool_ppc_protect`
```sql
CREATE TABLE IF NOT EXISTS adtool_ppc_protect (item_id TEXT PRIMARY KEY, account TEXT DEFAULT '', why TEXT DEFAULT '', orders_7d INTEGER DEFAULT 0, orders_30d INTEGER DEFAULT 0, orders_60d INTEGER DEFAULT 0, source TEXT DEFAULT 'auto', added_by TEXT DEFAULT '', added_at TEXT, removed_at TEXT DEFAULT '', updated_at TEXT);
```
Night copy to Google Sheets: **no**

## `adtool_ppc_reports`
```sql
CREATE TABLE IF NOT EXISTS adtool_ppc_reports (day TEXT PRIMARY KEY, made_at TEXT, json TEXT);
```
Night copy to Google Sheets: **no**

## `adtool_ppc_revisions`
```sql
CREATE TABLE IF NOT EXISTS adtool_ppc_revisions (item_id TEXT NOT NULL, stage TEXT NOT NULL, account TEXT DEFAULT '', due_at TEXT DEFAULT '', handed_at TEXT DEFAULT '', back_at TEXT DEFAULT '', back_by TEXT DEFAULT '', campaign_id TEXT DEFAULT '', plan_json TEXT DEFAULT '', note TEXT DEFAULT '', status TEXT DEFAULT 'due', PRIMARY KEY (item_id, stage));
```
Night copy to Google Sheets: **no**

## `adtool_price_day`
```sql
CREATE TABLE IF NOT EXISTS adtool_price_day (item_id TEXT NOT NULL, day TEXT NOT NULL, price REAL, PRIMARY KEY (item_id, day));
```
Night copy to Google Sheets: **no**

## `adtool_profiles`
```sql
CREATE TABLE IF NOT EXISTS adtool_profiles (scope TEXT NOT NULL, scope_id TEXT NOT NULL, kind TEXT NOT NULL, computed_day TEXT NOT NULL, json TEXT, PRIMARY KEY (scope, scope_id, kind, computed_day));
CREATE INDEX IF NOT EXISTS idx_adtp_latest ON adtool_profiles (scope, kind, computed_day);
```
Night copy to Google Sheets: **no**

## `adtool_pulse_plan`
```sql
CREATE TABLE IF NOT EXISTS adtool_pulse_plan (day TEXT NOT NULL, account TEXT NOT NULL, item_id TEXT NOT NULL, cohort INTEGER, campaign_id TEXT DEFAULT '', campaign_name TEXT DEFAULT '', title TEXT DEFAULT '', price REAL, new_price REAL, unit_profit_30d REAL, units_30d INTEGER, eligible INTEGER DEFAULT 0, reason TEXT DEFAULT '', step TEXT DEFAULT 'planned', mode TEXT DEFAULT 'shadow', cut_at TEXT DEFAULT '', readd_at TEXT DEFAULT '', restored_at TEXT DEFAULT '', done_at TEXT DEFAULT '', updated_at TEXT, PRIMARY KEY (day, account, item_id));
CREATE INDEX IF NOT EXISTS idx_adtpulse_step ON adtool_pulse_plan (step, day);
```
Night copy to Google Sheets: **no**

## `adtool_regimes`
```sql
CREATE TABLE IF NOT EXISTS adtool_regimes (scope TEXT, scope_id TEXT, kind TEXT, detected_day TEXT, note TEXT DEFAULT '', shape_json TEXT, PRIMARY KEY (scope, scope_id, kind, detected_day));
```
Night copy to Google Sheets: **no**

## `adtool_reports`
```sql
CREATE TABLE IF NOT EXISTS adtool_reports (day TEXT PRIMARY KEY, generated_at TEXT, json TEXT, pdf_asset TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `adtool_roas`
```sql
CREATE TABLE IF NOT EXISTS adtool_roas (day TEXT PRIMARY KEY, computed_at TEXT, json TEXT);
```
Night copy to Google Sheets: **no**

## `adtool_rule_scores`
```sql
CREATE TABLE IF NOT EXISTS adtool_rule_scores (rule_id TEXT, scored_day TEXT, decisions INTEGER, right_n INTEGER, score REAL, trusted INTEGER DEFAULT 1, PRIMARY KEY (rule_id, scored_day));
```
Night copy to Google Sheets: **no**

## `adtool_sale_membership_day`
```sql
CREATE TABLE IF NOT EXISTS adtool_sale_membership_day (account TEXT NOT NULL, item_id TEXT NOT NULL, day TEXT NOT NULL, promo_id TEXT DEFAULT '', in_sale INTEGER DEFAULT 0, basis TEXT DEFAULT 'none', discount_pct REAL, disc_src TEXT DEFAULT '', price REAL, updated_at TEXT, PRIMARY KEY (account, item_id, day));
ALTER TABLE adtool_sale_membership_day ADD COLUMN event_promo TEXT DEFAULT '';
ALTER TABLE adtool_sale_membership_day ADD COLUMN proof_basis TEXT DEFAULT '';
ALTER TABLE adtool_sale_membership_day ADD COLUMN skip_reason TEXT DEFAULT '';
ALTER TABLE adtool_sale_membership_day ADD COLUMN added INTEGER DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_adt_sale_mem_item ON adtool_sale_membership_day (item_id, day);
```
Night copy to Google Sheets: **no**

## `adtool_sale_tasks`
```sql
CREATE TABLE IF NOT EXISTS adtool_sale_tasks (task_id TEXT PRIMARY KEY, account TEXT, item_id TEXT, kind TEXT, eligible_on TEXT, status TEXT DEFAULT 'open', created_at TEXT, done_by TEXT DEFAULT '', done_at TEXT DEFAULT '', note TEXT DEFAULT '');
CREATE UNIQUE INDEX IF NOT EXISTS uq_adt_sale_task_open ON adtool_sale_tasks (account, item_id, kind);
```
Night copy to Google Sheets: **no**

## `adtool_sale_timeline`
```sql
CREATE TABLE IF NOT EXISTS adtool_sale_timeline (account TEXT NOT NULL, item_id TEXT NOT NULL, promo_id TEXT DEFAULT '', added_on TEXT DEFAULT '', removed_on TEXT DEFAULT '', restriction_end TEXT DEFAULT '', eligible_on TEXT DEFAULT '', status TEXT DEFAULT '', updated_at TEXT, PRIMARY KEY (account, item_id, promo_id));
ALTER TABLE adtool_sale_timeline ADD COLUMN eligible_basis TEXT DEFAULT '';
```
Night copy to Google Sheets: **no**

## `adtool_scope_day`
```sql
CREATE TABLE IF NOT EXISTS adtool_scope_day (scope TEXT NOT NULL, scope_id TEXT NOT NULL, day TEXT NOT NULL, listings INTEGER DEFAULT 0, orders INTEGER DEFAULT 0, units INTEGER DEFAULT 0, revenue REAL DEFAULT 0, actual_profit REAL, clicks INTEGER DEFAULT 0, spend REAL DEFAULT 0, attr_units INTEGER DEFAULT 0, attr_revenue REAL DEFAULT 0, ad_profit REAL, zero_sale_spend REAL DEFAULT 0, losers INTEGER DEFAULT 0, PRIMARY KEY (scope, scope_id, day));
```
Night copy to Google Sheets: **no**

## `adtool_scope_hour`
```sql
CREATE TABLE IF NOT EXISTS adtool_scope_hour (scope TEXT NOT NULL, scope_id TEXT NOT NULL, day TEXT NOT NULL, hour INTEGER NOT NULL, orders INTEGER DEFAULT 0, units INTEGER DEFAULT 0, revenue REAL DEFAULT 0, spend_s REAL DEFAULT 0, clicks_s INTEGER DEFAULT 0, attr_units_s INTEGER DEFAULT 0, PRIMARY KEY (scope, scope_id, day, hour));
```
Night copy to Google Sheets: **no**

## `adtool_stage_events`
```sql
CREATE TABLE IF NOT EXISTS adtool_stage_events (item_id TEXT, day TEXT, from_stage TEXT, to_stage TEXT, account TEXT DEFAULT '', PRIMARY KEY (item_id, day));
```
Night copy to Google Sheets: **no**

## `adtool_stages`
```sql
CREATE TABLE IF NOT EXISTS adtool_stages (account TEXT, item_id TEXT NOT NULL, day TEXT NOT NULL, stage TEXT, label TEXT DEFAULT '', confidence REAL, slope28 REAL, level28 REAL, peak_level REAL, days_in_stage INTEGER, changepoint_day TEXT DEFAULT '', PRIMARY KEY (item_id, day));
CREATE INDEX IF NOT EXISTS idx_adts_day ON adtool_stages (day, stage);
```
Night copy to Google Sheets: **no**

## `alert_log`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `to_addr`, `type`, `message`, `ref`, `created_at`, `resolved_at`, `resolved_by`, `note`
Night copy to Google Sheets: **yes**

## `ali_refunds`
```sql
CREATE TABLE IF NOT EXISTS ali_refunds (account TEXT, row_no INTEGER, ref_date TEXT DEFAULT '', ebay_order TEXT DEFAULT '', ali_order TEXT DEFAULT '', amount REAL DEFAULT 0, synced_at TEXT DEFAULT '', PRIMARY KEY (account, row_no));
```
Night copy to Google Sheets: **no**

## `audit`
```sql
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT DEFAULT '', action TEXT DEFAULT '', target TEXT DEFAULT '',
  old TEXT DEFAULT '', new TEXT DEFAULT '', at TEXT DEFAULT ''
);
```
Night copy to Google Sheets: **yes**

## `auto_msgs`
```sql
CREATE TABLE IF NOT EXISTS auto_msgs (
  account TEXT NOT NULL, trigger_kind TEXT NOT NULL,
  template TEXT DEFAULT '', delay_min INTEGER DEFAULT 0, enabled INTEGER DEFAULT 0,
  PRIMARY KEY (account, trigger_kind)
);
ALTER TABLE auto_msgs ADD COLUMN subject TEXT DEFAULT '';
```
Night copy to Google Sheets: **no**

## `automsg_queue`
```sql
CREATE TABLE IF NOT EXISTS automsg_queue (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  account      TEXT NOT NULL,
  trigger_kind TEXT NOT NULL,
  ref          TEXT NOT NULL,       -- the event's identity: fb:<id>, ret:<id>, ship:<order>…
  buyer        TEXT DEFAULT '',
  order_id     TEXT DEFAULT '',
  item_id      TEXT DEFAULT '',
  body         TEXT DEFAULT '',
  due_at       TEXT DEFAULT '',
  status       TEXT DEFAULT 'QUEUED',  -- QUEUED → SENDING → SENT/FAIL · SHADOW · CANCELLED
  detail       TEXT DEFAULT '',
  created_at   TEXT DEFAULT ''
);
ALTER TABLE automsg_queue ADD COLUMN subject TEXT DEFAULT '';
CREATE UNIQUE INDEX IF NOT EXISTS uq_automsg_ref ON automsg_queue (account, trigger_kind, ref);
```
Night copy to Google Sheets: **no**

## `book_day_state`
```sql
CREATE TABLE IF NOT EXISTS book_day_state (account TEXT, day TEXT, tab TEXT DEFAULT '', mode TEXT DEFAULT '', hash TEXT DEFAULT '', gt TEXT DEFAULT '', rows TEXT DEFAULT '', before TEXT DEFAULT '', note TEXT DEFAULT '', at TEXT DEFAULT '', PRIMARY KEY (account, day));
```
Night copy to Google Sheets: **no**

## `book_refund_log`
```sql
CREATE TABLE IF NOT EXISTS book_refund_log (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, account TEXT DEFAULT '', kind TEXT DEFAULT '', body TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `buyer_messages`
```sql
CREATE TABLE IF NOT EXISTS buyer_messages (
  msg_id TEXT PRIMARY KEY, account TEXT NOT NULL, buyer TEXT DEFAULT '',
  text TEXT DEFAULT '', received_at TEXT DEFAULT '', answered INTEGER DEFAULT 0
);
ALTER TABLE buyer_messages ADD COLUMN item_id TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_bm_buyer_nc ON buyer_messages (buyer COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_bm_received ON buyer_messages (received_at);
```
Night copy to Google Sheets: **no**

## `campaign_ads`
```sql
CREATE TABLE IF NOT EXISTS campaign_ads (
  account     TEXT NOT NULL,
  campaign_id TEXT NOT NULL,
  listing_id  TEXT NOT NULL,
  ad_id       TEXT DEFAULT '',
  bid_pct     TEXT DEFAULT '',
  synced_at   TEXT DEFAULT '',
  PRIMARY KEY (account, campaign_id, listing_id)
);
ALTER TABLE campaign_ads ADD COLUMN ad_records INTEGER DEFAULT 1;
ALTER TABLE campaign_ads ADD COLUMN ad_status TEXT;
ALTER TABLE campaign_ads ADD COLUMN ad_group TEXT;
CREATE INDEX IF NOT EXISTS idx_campaign_ads_listing ON campaign_ads (listing_id);
CREATE INDEX IF NOT EXISTS idx_campaign_ads_by_listing ON campaign_ads (listing_id);
CREATE INDEX IF NOT EXISTS idx_campaign_ads_listing ON campaign_ads (account, listing_id);
```
Night copy to Google Sheets: **yes**

## `campaign_events`
```sql
CREATE TABLE IF NOT EXISTS campaign_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  account     TEXT NOT NULL,
  campaign    TEXT DEFAULT '',
  item_id     TEXT DEFAULT '',
  change_type TEXT DEFAULT '',
  old         TEXT DEFAULT '',
  new         TEXT DEFAULT '',
  actor       TEXT DEFAULT '',        -- ONLY when the change went through the portal (honesty rule)
  at          TEXT DEFAULT ''
);
ALTER TABLE campaign_events ADD COLUMN campaign_id TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_campev_item_rule ON campaign_events (item_id, change_type, at);
CREATE INDEX IF NOT EXISTS idx_campev_account_at ON campaign_events (account, at);
```
Night copy to Google Sheets: **no**

## `campaigns`
```sql
CREATE TABLE IF NOT EXISTS campaigns (
  account     TEXT NOT NULL,
  campaign_id TEXT NOT NULL,
  name        TEXT DEFAULT '',
  status      TEXT DEFAULT '',
  budget      TEXT DEFAULT '',
  synced_at   TEXT DEFAULT '',
  PRIMARY KEY (account, campaign_id)
);
ALTER TABLE campaigns ADD COLUMN ads_synced_at TEXT;
ALTER TABLE campaigns ADD COLUMN ad_rate_strategy TEXT DEFAULT '';
ALTER TABLE campaigns ADD COLUMN funding_json TEXT DEFAULT '';
```
Night copy to Google Sheets: **yes**

## `cases`
```sql
CREATE TABLE IF NOT EXISTS cases (
  case_id TEXT PRIMARY KEY, account TEXT NOT NULL, kind TEXT DEFAULT '',
  order_id TEXT DEFAULT '', item_id TEXT DEFAULT '', buyer TEXT DEFAULT '',
  reason TEXT DEFAULT '', status TEXT DEFAULT '', opened_at TEXT DEFAULT '',
  closed_at TEXT DEFAULT '', payload_json TEXT DEFAULT ''
);
ALTER TABLE cases ADD COLUMN detail_json TEXT DEFAULT '';
ALTER TABLE cases ADD COLUMN detail_at TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_cases_buyer_nc ON cases (buyer COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_cases_order ON cases (order_id);
CREATE INDEX IF NOT EXISTS idx_cases_account ON cases (account, status);
```
Night copy to Google Sheets: **yes**

## `central_fill`
```sql
CREATE TABLE IF NOT EXISTS central_fill (item_id TEXT PRIMARY KEY, account TEXT DEFAULT '', hunt_id TEXT DEFAULT '', status TEXT DEFAULT '', rows TEXT DEFAULT '', written INTEGER DEFAULT 0, kept INTEGER DEFAULT 0, tries INTEGER DEFAULT 0, last_at TEXT, note TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `cost_history`
```sql
CREATE TABLE IF NOT EXISTS cost_history (id INTEGER PRIMARY KEY AUTOINCREMENT, item_id TEXT NOT NULL, account TEXT DEFAULT '', old_cost REAL DEFAULT 0, new_cost REAL DEFAULT 0, delta_p INTEGER DEFAULT 0, tier TEXT DEFAULT '', supplier TEXT DEFAULT '', seen_at TEXT, seen_day TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_cost_history_item ON cost_history (item_id, seen_at);
CREATE INDEX IF NOT EXISTS idx_cost_history_day ON cost_history (seen_day);
```
Night copy to Google Sheets: **no**

## `cpc_live_events`
```sql
CREATE TABLE IF NOT EXISTS cpc_live_events (id INTEGER PRIMARY KEY AUTOINCREMENT, account TEXT, listing_id TEXT, campaign_id TEXT, live_at TEXT, task_id INTEGER);
CREATE INDEX IF NOT EXISTS idx_cle_listing ON cpc_live_events (listing_id, live_at);
```
Night copy to Google Sheets: **no**

## `cs_auto`
```sql
CREATE TABLE IF NOT EXISTS cs_auto (k TEXT PRIMARY KEY, kind TEXT DEFAULT '', account TEXT DEFAULT '', ref TEXT DEFAULT '', order_id TEXT DEFAULT '', buyer TEXT DEFAULT '', item_id TEXT DEFAULT '', deadline TEXT DEFAULT '', amount REAL DEFAULT 0, decision TEXT DEFAULT '', status TEXT DEFAULT '', note TEXT DEFAULT '', mode TEXT DEFAULT '', flag TEXT DEFAULT '', tries INTEGER DEFAULT 0, created_at TEXT DEFAULT '', updated_at TEXT DEFAULT '', done_at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `cs_auto_runs`
```sql
CREATE TABLE IF NOT EXISTS cs_auto_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT DEFAULT '', at TEXT DEFAULT '', midnight INTEGER DEFAULT 0, mode TEXT DEFAULT '', report TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `cs_case_actions`
```sql
CREATE TABLE IF NOT EXISTS cs_case_actions (id INTEGER PRIMARY KEY AUTOINCREMENT, case_key TEXT DEFAULT '', account TEXT DEFAULT '', order_id TEXT DEFAULT '', kind TEXT DEFAULT '', detail TEXT DEFAULT '', sheet TEXT DEFAULT '', tab TEXT DEFAULT '', row_no INTEGER DEFAULT 0, note TEXT DEFAULT '', by TEXT DEFAULT '', at TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_csca_case ON cs_case_actions (case_key);
```
Night copy to Google Sheets: **no**

## `cs_lookup_cache`
```sql
CREATE TABLE IF NOT EXISTS cs_lookup_cache (case_key TEXT PRIMARY KEY, json TEXT, at TEXT);
```
Night copy to Google Sheets: **no**

## `cs_member_cache`
```sql
CREATE TABLE IF NOT EXISTS cs_member_cache (k TEXT PRIMARY KEY, json TEXT, at TEXT);
```
Night copy to Google Sheets: **no**

## `cs_metrics`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `account`, `metric_type`, `json`, `synced_at` · unique on `account, metric_type`
Night copy to Google Sheets: **yes**

## `cs_nature_learn`
```sql
CREATE TABLE IF NOT EXISTS cs_nature_learn (id INTEGER PRIMARY KEY AUTOINCREMENT, case_key TEXT DEFAULT '', account TEXT DEFAULT '', from_nature TEXT DEFAULT '', to_nature TEXT DEFAULT '', action TEXT DEFAULT '', text TEXT DEFAULT '', note TEXT DEFAULT '', by TEXT DEFAULT '', at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `cs_playbook`
```sql
CREATE TABLE IF NOT EXISTS cs_playbook (tool TEXT, tid TEXT, cat TEXT, name TEXT, kw TEXT, flag TEXT, tip TEXT, type TEXT, next TEXT, reason TEXT, variants TEXT, sort INTEGER DEFAULT 0, active INTEGER DEFAULT 1, updated_by TEXT DEFAULT '', updated_at TEXT DEFAULT '', PRIMARY KEY (tool, tid));
```
Night copy to Google Sheets: **no**

## `cs_po_done`
```sql
CREATE TABLE IF NOT EXISTS cs_po_done (case_id TEXT PRIMARY KEY, status TEXT DEFAULT '', by TEXT DEFAULT '', email TEXT DEFAULT '', at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `cs_refund_box`
```sql
CREATE TABLE IF NOT EXISTS cs_refund_box (ref TEXT PRIMARY KEY, day TEXT DEFAULT '', row_no INTEGER DEFAULT 0, account TEXT DEFAULT '', kind TEXT DEFAULT '', title TEXT DEFAULT '', buyer TEXT DEFAULT '', ebay_amount REAL DEFAULT 0, sheet_typ TEXT DEFAULT '', approval TEXT DEFAULT '', deadline TEXT DEFAULT '', go INTEGER DEFAULT 0, checks TEXT DEFAULT '', plan TEXT DEFAULT '', status TEXT DEFAULT '', choice TEXT DEFAULT '', amount REAL DEFAULT 0, by TEXT DEFAULT '', added_at TEXT DEFAULT '', checked_at TEXT DEFAULT '', sent_at TEXT DEFAULT '', note TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `cs_refund_recon_paid`
```sql
CREATE TABLE IF NOT EXISTS cs_refund_recon_paid (order_id TEXT PRIMARY KEY, account TEXT DEFAULT '', paid REAL DEFAULT 0, status TEXT DEFAULT '', checked_at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `cs_sent_msgs`
```sql
CREATE TABLE IF NOT EXISTS cs_sent_msgs (k TEXT PRIMARY KEY, account TEXT, buyer TEXT, item_id TEXT, at TEXT, subject TEXT);
CREATE INDEX IF NOT EXISTS idx_cssm_buyer_nc ON cs_sent_msgs (buyer COLLATE NOCASE);
```
Night copy to Google Sheets: **no**

## `cs_shadow_cases`
```sql
CREATE TABLE IF NOT EXISTS cs_shadow_cases (case_key TEXT PRIMARY KEY, account TEXT DEFAULT '', account_name TEXT DEFAULT '', seller TEXT DEFAULT '', buyer TEXT DEFAULT '', item_id TEXT DEFAULT '', item_title TEXT DEFAULT '', item_image TEXT DEFAULT '', item_url TEXT DEFAULT '', price TEXT DEFAULT '', at TEXT DEFAULT '', day TEXT DEFAULT '', time_uk TEXT DEFAULT '', nature TEXT DEFAULT '', nature_name TEXT DEFAULT '', action TEXT DEFAULT '', why TEXT DEFAULT '', buyer_msg TEXT DEFAULT '', history_json TEXT DEFAULT '[]', draft TEXT DEFAULT '', handoff_json TEXT DEFAULT '[]', evidence_json TEXT DEFAULT '{}', team_json TEXT DEFAULT 'null', reply_to_id TEXT DEFAULT '', channel TEXT DEFAULT 'member', policy_id INTEGER DEFAULT 0, pushed_at TEXT DEFAULT '', decision TEXT DEFAULT '', final_text TEXT DEFAULT '', decided_by TEXT DEFAULT '', decided_at TEXT DEFAULT '', note TEXT DEFAULT '', sent_at TEXT DEFAULT '', sent_detail TEXT DEFAULT '', done INTEGER DEFAULT 0);
ALTER TABLE cs_shadow_cases ADD COLUMN options_json TEXT DEFAULT '[]';
ALTER TABLE cs_shadow_cases ADD COLUMN chosen INTEGER DEFAULT 0;
ALTER TABLE cs_shadow_cases ADD COLUMN ignored_at TEXT DEFAULT '';
ALTER TABLE cs_shadow_cases ADD COLUMN ignored_n INTEGER DEFAULT 0;
ALTER TABLE cs_shadow_cases ADD COLUMN media_json TEXT;
ALTER TABLE cs_shadow_cases ADD COLUMN sent_media TEXT DEFAULT '';
ALTER TABLE cs_shadow_cases ADD COLUMN replied_at TEXT DEFAULT '';
ALTER TABLE cs_shadow_cases ADD COLUMN nature_set TEXT DEFAULT '';
ALTER TABLE cs_shadow_cases ADD COLUMN nature_set_by TEXT DEFAULT '';
ALTER TABLE cs_shadow_cases ADD COLUMN nature_set_at TEXT DEFAULT '';
ALTER TABLE cs_shadow_cases ADD COLUMN read_at TEXT DEFAULT '';
ALTER TABLE cs_shadow_cases ADD COLUMN read_by TEXT DEFAULT '';
ALTER TABLE cs_shadow_cases ADD COLUMN pick_json TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_cssc_buyer_nc ON cs_shadow_cases (buyer COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_cssc_day ON cs_shadow_cases (day, account);
```
Night copy to Google Sheets: **no**

## `cs_shadow_meta`
```sql
CREATE TABLE IF NOT EXISTS cs_shadow_meta (key TEXT PRIMARY KEY, value TEXT DEFAULT '', updated_at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `cs_shadow_policy`
```sql
CREATE TABLE IF NOT EXISTS cs_shadow_policy (id INTEGER PRIMARY KEY AUTOINCREMENT, nature TEXT DEFAULT '', action TEXT DEFAULT '', account TEXT DEFAULT '', statement TEXT DEFAULT '', template TEXT DEFAULT '', from_case TEXT DEFAULT '', created_by TEXT DEFAULT '', created_at TEXT DEFAULT '', active INTEGER DEFAULT 1);
```
Night copy to Google Sheets: **no**

## `cs_standards`
```sql
CREATE TABLE IF NOT EXISTS cs_standards (
  account   TEXT PRIMARY KEY,
  json      TEXT DEFAULT '',
  synced_at TEXT DEFAULT ''
);
```
Night copy to Google Sheets: **yes**

## `cs_stepin`
```sql
CREATE TABLE IF NOT EXISTS cs_stepin (ref TEXT PRIMARY KEY, kind TEXT DEFAULT '', account TEXT DEFAULT '', inquiry_id TEXT DEFAULT '', case_id TEXT DEFAULT '', order_id TEXT DEFAULT '', item_id TEXT DEFAULT '', txn_id TEXT DEFAULT '', buyer TEXT DEFAULT '', title TEXT DEFAULT '', claim REAL DEFAULT 0, input TEXT DEFAULT '', facts TEXT DEFAULT '{}', message TEXT DEFAULT '', opens_at TEXT DEFAULT '', ebay_status TEXT DEFAULT '', checks TEXT DEFAULT '[]', go INTEGER DEFAULT 0, status TEXT DEFAULT '', outcome TEXT DEFAULT '', batch TEXT DEFAULT '', by TEXT DEFAULT '', added_at TEXT DEFAULT '', checked_at TEXT DEFAULT '', queued_at TEXT DEFAULT '', claimed_at TEXT DEFAULT '', sent_at TEXT DEFAULT '', concluded_at TEXT DEFAULT '', watched_at TEXT DEFAULT '', attempts INTEGER DEFAULT 0, note TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_stepin_status ON cs_stepin (status, opens_at);
```
Night copy to Google Sheets: **no**

## `cs_stepin_inbox`
```sql
CREATE TABLE IF NOT EXISTS cs_stepin_inbox (token TEXT PRIMARY KEY, status TEXT DEFAULT 'PENDING', note TEXT DEFAULT '', refs TEXT DEFAULT '', by TEXT DEFAULT '', at TEXT DEFAULT '', done_at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `cs_stepin_runs`
```sql
CREATE TABLE IF NOT EXISTS cs_stepin_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT DEFAULT '', kind TEXT DEFAULT '', report TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `cs_tool_log`
```sql
CREATE TABLE IF NOT EXISTS cs_tool_log (id INTEGER PRIMARY KEY AUTOINCREMENT, tool TEXT, tid TEXT, variant_label TEXT, account TEXT, order_id TEXT, case_id TEXT, used_by TEXT, used_at TEXT);
CREATE INDEX IF NOT EXISTS idx_ctl_at ON cs_tool_log (used_at);
```
Night copy to Google Sheets: **no**

## `daily_health`
```sql
CREATE TABLE IF NOT EXISTS daily_health (
  day        TEXT NOT NULL,
  account    TEXT NOT NULL,
  listings   INTEGER DEFAULT 0,
  orders_7d  INTEGER DEFAULT 0,
  revenue_7d REAL DEFAULT 0,
  loss_items INTEGER DEFAULT 0,
  json       TEXT DEFAULT '',
  PRIMARY KEY (day, account)
);
```
Night copy to Google Sheets: **yes**

## `dup_state`
```sql
CREATE TABLE IF NOT EXISTS dup_state (
  account     TEXT NOT NULL,
  listing_id  TEXT NOT NULL,
  first_seen  TEXT DEFAULT '',     -- ms epoch; alert only after 90 min continuously duplicated
  alerted_day TEXT DEFAULT '',     -- UK day of the last feed entry for this item
  PRIMARY KEY (account, listing_id)
);
```
Night copy to Google Sheets: **no**

## `ebay_notices`
```sql
CREATE TABLE IF NOT EXISTS ebay_notices (msg_id TEXT PRIMARY KEY, account TEXT DEFAULT '', sender TEXT DEFAULT '', subject TEXT DEFAULT '', item_id TEXT DEFAULT '', at TEXT DEFAULT '', read INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS idx_ebn_at ON ebay_notices (at);
```
Night copy to Google Sheets: **no**

## `engine_config`
```sql
CREATE TABLE IF NOT EXISTS engine_config (k TEXT PRIMARY KEY, v TEXT NOT NULL DEFAULT '');
```
Night copy to Google Sheets: **no**

## `err_log`
```sql
CREATE TABLE IF NOT EXISTS err_log (ts TEXT, action TEXT, email TEXT, msg TEXT);
```
Night copy to Google Sheets: **no**

## `feedback`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `fb_key`, `account`, `type`, `item_id`, `order_line`, `buyer`, `text`, `at`, `synced_at`, `revised`, `checked_at`, `prev_type`, `prev_text`, `revised_at`
Night copy to Google Sheets: **yes**

## `feedback_summary`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `account`, `score`, `pos_pct`, `pos_30d`, `neu_30d`, `neg_30d`, `json`, `synced_at` · unique on `account`
Night copy to Google Sheets: **yes**

## `golive`
```sql
CREATE TABLE IF NOT EXISTS golive (item_id TEXT PRIMARY KEY, account TEXT, title TEXT, ali_link TEXT, lister TEXT, published_by TEXT, live_at TEXT);
```
Night copy to Google Sheets: **no**

## `golive_campaign`
```sql
CREATE TABLE IF NOT EXISTS golive_campaign (item_id TEXT PRIMARY KEY, campaign_type TEXT DEFAULT '', set_by TEXT DEFAULT '', set_at TEXT);
```
Night copy to Google Sheets: **no**

## `ha_jobs`
```sql
CREATE TABLE IF NOT EXISTS ha_jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, ebay_item TEXT, ali_url TEXT, keyword TEXT, prime_title TEXT, prime_price REAL, prime_desc TEXT, draft_title TEXT, status TEXT, created_at TEXT, done_at TEXT, result_json TEXT, note TEXT);
ALTER TABLE ha_jobs ADD COLUMN kind TEXT DEFAULT 'ali';
```
Night copy to Google Sheets: **no**

## `hi_candidates`
```sql
CREATE TABLE IF NOT EXISTS hi_candidates (item_id TEXT PRIMARY KEY, rest_id TEXT DEFAULT '', title TEXT DEFAULT '', price REAL DEFAULT 0, image TEXT DEFAULT '', url TEXT DEFAULT '', seller TEXT DEFAULT '', seller_fb REAL DEFAULT -1, seller_score INTEGER DEFAULT -1, category_id TEXT DEFAULT '', category TEXT DEFAULT '', condition TEXT DEFAULT '', location TEXT DEFAULT '', created TEXT DEFAULT '', free_ship INTEGER DEFAULT -1, ship_cost REAL DEFAULT -1, kw TEXT DEFAULT '', kws TEXT DEFAULT '', first_seen TEXT DEFAULT '', last_seen TEXT DEFAULT '', seen INTEGER DEFAULT 0, rank INTEGER DEFAULT 0, is_new INTEGER DEFAULT 0, sold INTEGER DEFAULT -1, sold_at TEXT DEFAULT '', sold_first INTEGER DEFAULT -1, sold_first_at TEXT DEFAULT '', qty_avail INTEGER DEFAULT -1, reads INTEGER DEFAULT 0, vel7 REAL DEFAULT -1, vel_all REAL DEFAULT -1, score INTEGER DEFAULT -1, score_json TEXT DEFAULT '', supplier_json TEXT DEFAULT '', our_match TEXT DEFAULT '', status TEXT DEFAULT '', status_by TEXT DEFAULT '', status_at TEXT DEFAULT '', hunt_id TEXT DEFAULT '', updated_at TEXT DEFAULT '');
ALTER TABLE hi_candidates ADD COLUMN brand TEXT DEFAULT '';
ALTER TABLE hi_candidates ADD COLUMN cat_path TEXT DEFAULT '';
ALTER TABLE hi_candidates ADD COLUMN top_rated INTEGER DEFAULT -1;
ALTER TABLE hi_candidates ADD COLUMN deliv_days REAL DEFAULT -1;
ALTER TABLE hi_candidates ADD COLUMN vars INTEGER DEFAULT 0;
ALTER TABLE hi_candidates ADD COLUMN full_at TEXT DEFAULT '';
ALTER TABLE hi_candidates ADD COLUMN pic_ref TEXT DEFAULT '';
ALTER TABLE hi_candidates ADD COLUMN pic_at TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_hic_status ON hi_candidates (status, score);
CREATE INDEX IF NOT EXISTS idx_hic_seen ON hi_candidates (last_seen);
CREATE INDEX IF NOT EXISTS idx_hic_kw ON hi_candidates (kw);
CREATE INDEX IF NOT EXISTS idx_hic_loc ON hi_candidates (location, sold);
```
Night copy to Google Sheets: **no**

## `hi_keywords`
```sql
CREATE TABLE IF NOT EXISTS hi_keywords (kw TEXT PRIMARY KEY, category TEXT DEFAULT '', source TEXT DEFAULT 'seed', added_by TEXT DEFAULT '', added_at TEXT DEFAULT '', active INTEGER DEFAULT 1, last_scan TEXT DEFAULT '', scans INTEGER DEFAULT 0, total_results INTEGER DEFAULT -1, prev_results INTEGER DEFAULT -1, new_7d INTEGER DEFAULT -1, note TEXT DEFAULT '');
ALTER TABLE hi_keywords ADD COLUMN best INTEGER DEFAULT -1;
ALTER TABLE hi_keywords ADD COLUMN deep_at TEXT DEFAULT '';
ALTER TABLE hi_keywords ADD COLUMN nl_at TEXT DEFAULT '';
```
Night copy to Google Sheets: **no**

## `hi_meta`
```sql
CREATE TABLE IF NOT EXISTS hi_meta (k TEXT PRIMARY KEY, v TEXT DEFAULT '', at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `hi_outcomes`
```sql
CREATE TABLE IF NOT EXISTS hi_outcomes (item_id TEXT PRIMARY KEY, hunt_id TEXT DEFAULT '', hunter_email TEXT DEFAULT '', account TEXT DEFAULT '', category TEXT DEFAULT '', title TEXT DEFAULT '', listed_at TEXT DEFAULT '', d7 INTEGER DEFAULT 0, d30 INTEGER DEFAULT 0, d60 INTEGER DEFAULT 0, d90 INTEGER DEFAULT 0, rev90 REAL DEFAULT 0, age_days INTEGER DEFAULT 0, computed_at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `hi_rules`
```sql
CREATE TABLE IF NOT EXISTS hi_rules (preset TEXT PRIMARY KEY, json TEXT DEFAULT '', updated_by TEXT DEFAULT '', updated_at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `hi_scan_log`
```sql
CREATE TABLE IF NOT EXISTS hi_scan_log (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT DEFAULT '', job TEXT DEFAULT '', kw TEXT DEFAULT '', calls INTEGER DEFAULT 0, results INTEGER DEFAULT 0, new_items INTEGER DEFAULT 0, note TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `hi_sellers`
```sql
CREATE TABLE IF NOT EXISTS hi_sellers (seller TEXT PRIMARY KEY, fb_score INTEGER DEFAULT -1, mined_at TEXT DEFAULT '', mined_n INTEGER DEFAULT 0, mined_new INTEGER DEFAULT 0, note TEXT DEFAULT '', status TEXT DEFAULT '', status_by TEXT DEFAULT '', status_at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `hi_sightings`
```sql
CREATE TABLE IF NOT EXISTS hi_sightings (kw TEXT NOT NULL, item_id TEXT NOT NULL, day TEXT NOT NULL, rank INTEGER DEFAULT 0, price REAL DEFAULT 0, PRIMARY KEY (kw, item_id, day));
CREATE INDEX IF NOT EXISTS idx_his_day ON hi_sightings (day);
CREATE INDEX IF NOT EXISTS idx_his_item ON hi_sightings (item_id, day);
```
Night copy to Google Sheets: **no**

## `hi_snap`
```sql
CREATE TABLE IF NOT EXISTS hi_snap (item_id TEXT NOT NULL, day TEXT NOT NULL, sold INTEGER DEFAULT -1, price REAL DEFAULT 0, qty INTEGER DEFAULT -1, PRIMARY KEY (item_id, day));
```
Night copy to Google Sheets: **no**

## `hi_supplier_cands`
```sql
CREATE TABLE IF NOT EXISTS hi_supplier_cands (item_id TEXT NOT NULL, pid TEXT NOT NULL, url TEXT DEFAULT '', title TEXT DEFAULT '', price TEXT DEFAULT '', price_gbp REAL DEFAULT -1, rating REAL DEFAULT 0, reviews INTEGER DEFAULT 0, sold INTEGER DEFAULT 0, store TEXT DEFAULT '', store_fb REAL DEFAULT 0, choice INTEGER DEFAULT 0, ship_uk INTEGER DEFAULT -1, qty INTEGER DEFAULT -1, free_ship INTEGER DEFAULT 0, delivery TEXT DEFAULT '', passes INTEGER DEFAULT 0, src TEXT DEFAULT '', found_at TEXT DEFAULT '', PRIMARY KEY (item_id, pid));
ALTER TABLE hi_supplier_cands ADD COLUMN img TEXT DEFAULT '';
ALTER TABLE hi_supplier_cands ADD COLUMN img_rank INTEGER DEFAULT 0;
ALTER TABLE hi_supplier_cands ADD COLUMN sim INTEGER DEFAULT -1;
ALTER TABLE hi_supplier_cands ADD COLUMN pd INTEGER DEFAULT -1;
```
Night copy to Google Sheets: **no**

## `hi_time`
```sql
CREATE TABLE IF NOT EXISTS hi_time (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT DEFAULT '', token TEXT DEFAULT '', hunt_id TEXT DEFAULT '', started_at TEXT DEFAULT '', ended_at TEXT DEFAULT '', minutes REAL DEFAULT 0);
CREATE INDEX IF NOT EXISTS idx_hit_tok ON hi_time (token);
```
Night copy to Google Sheets: **no**

## `hi_tp`
```sql
CREATE TABLE IF NOT EXISTS hi_tp (kw TEXT PRIMARY KEY, at TEXT DEFAULT '', json TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `hunt_rows`
```sql
CREATE TABLE IF NOT EXISTS hunt_rows (hunt_id TEXT PRIMARY KEY, hunter_email TEXT, status TEXT, account TEXT, ts TEXT, vals TEXT, synced_at TEXT);
CREATE INDEX IF NOT EXISTS idx_hr_status ON hunt_rows (status);
CREATE INDEX IF NOT EXISTS idx_hr_hunter ON hunt_rows (hunter_email);
```
Night copy to Google Sheets: **no**

## `hunt_shadow`
```sql
CREATE TABLE IF NOT EXISTS hunt_shadow (hunt_id TEXT PRIMARY KEY, hunter_email TEXT, ts TEXT, real_status TEXT, shadow_accept INTEGER, reject_reason TEXT, req_missing TEXT, price_ok INTEGER, dup_of TEXT, divergent INTEGER, note TEXT, evaluated_at TEXT);
CREATE INDEX IF NOT EXISTS idx_hshadow_div ON hunt_shadow (divergent);
```
Night copy to Google Sheets: **no**

## `inbox_messages`
```sql
CREATE TABLE IF NOT EXISTS inbox_messages (msg_id TEXT PRIMARY KEY, thread_id TEXT, from_email TEXT, to_email TEXT, body TEXT, sent_at TEXT, read_at TEXT DEFAULT '', hidden TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_im_thread ON inbox_messages (thread_id, sent_at);
CREATE INDEX IF NOT EXISTS idx_im_unread ON inbox_messages (to_email, read_at);
```
Night copy to Google Sheets: **no**

## `inbox_threads`
```sql
CREATE TABLE IF NOT EXISTS inbox_threads (thread_id TEXT PRIMARY KEY, a_email TEXT, b_email TEXT, last_at TEXT, last_from TEXT, last_preview TEXT);
CREATE INDEX IF NOT EXISTS idx_it_a ON inbox_threads (a_email, last_at);
CREATE INDEX IF NOT EXISTS idx_it_b ON inbox_threads (b_email, last_at);
```
Night copy to Google Sheets: **no**

## `item_links`
```sql
CREATE TABLE IF NOT EXISTS item_links (item_id TEXT PRIMARY KEY, ali_link TEXT DEFAULT '', last_ali_order TEXT DEFAULT '', updated_at TEXT);
```
Night copy to Google Sheets: **no**

## `item_risk_ack`
```sql
CREATE TABLE IF NOT EXISTS item_risk_ack (tab TEXT NOT NULL, key TEXT NOT NULL, email TEXT, note TEXT, at TEXT, PRIMARY KEY (tab, key));
```
Night copy to Google Sheets: **no**

## `items_api`
```sql
CREATE TABLE IF NOT EXISTS items_api (
  item_id       TEXT PRIMARY KEY,
  account       TEXT NOT NULL,
  title         TEXT DEFAULT '',
  price         REAL DEFAULT 0,
  qty           INTEGER DEFAULT 0,
  status        TEXT DEFAULT '',
  image         TEXT DEFAULT '',
  sold_30d      INTEGER DEFAULT 0,
  api_synced_at TEXT DEFAULT ''
);
ALTER TABLE items_api ADD COLUMN primary_category TEXT;
CREATE INDEX IF NOT EXISTS idx_items_api_account ON items_api (account);
```
Night copy to Google Sheets: **yes**

## `items_facts`
```sql
CREATE TABLE IF NOT EXISTS items_facts (
  item_id       TEXT PRIMARY KEY,
  account       TEXT DEFAULT '',
  source        TEXT DEFAULT 'SHEET',  -- API | SHEET chip (G-2)
  ali_cost      REAL DEFAULT 0,
  sup1 TEXT DEFAULT '', sup2 TEXT DEFAULT '', sup3 TEXT DEFAULT '',
  sup1_link TEXT DEFAULT '', sup2_link TEXT DEFAULT '', sup3_link TEXT DEFAULT '',
  current_sup   TEXT DEFAULT '',
  oe            REAL DEFAULT 0,        -- Brain v17, computed at write time
  profit        REAL DEFAULT 0,
  roi           REAL DEFAULT 0,
  margin        REAL DEFAULT 0,
  avg_profit_7d REAL DEFAULT 0,
  campaign_name TEXT DEFAULT '',
  campaign_type TEXT DEFAULT '',
  notes         TEXT DEFAULT '',
  enriched_by   TEXT DEFAULT '',
  enriched_at   TEXT DEFAULT ''
);
ALTER TABLE items_facts ADD COLUMN category TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_items_facts_account ON items_facts (account);
```
Night copy to Google Sheets: **yes**

## `keyword_docs`
```sql
CREATE TABLE IF NOT EXISTS keyword_docs (id INTEGER PRIMARY KEY AUTOINCREMENT, account TEXT, listing_id TEXT, campaign_id TEXT, campaign_name TEXT, title TEXT, doc_link TEXT, outcome TEXT, decided_by TEXT, decided_at TEXT);
```
Night copy to Google Sheets: **no**

## `keyword_tasks`
```sql
CREATE TABLE IF NOT EXISTS keyword_tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT DEFAULT 'KEYWORD_DOC', account TEXT, listing_id TEXT, campaign_id TEXT, campaign_name TEXT, title TEXT, assignee TEXT, opens_at TEXT, due_at TEXT, status TEXT DEFAULT 'OPEN', outcome TEXT DEFAULT '', doc_link TEXT DEFAULT '', decided_by TEXT DEFAULT '', decided_at TEXT DEFAULT '', follow_ups INTEGER DEFAULT 0, live_at TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_kt_status ON keyword_tasks (status, opens_at);
```
Night copy to Google Sheets: **no**

## `ladder_decisions`
```sql
CREATE TABLE IF NOT EXISTS ladder_decisions (id INTEGER PRIMARY KEY AUTOINCREMENT, item_id TEXT, account TEXT, stage TEXT, decision TEXT, tier TEXT DEFAULT '', title_keywords TEXT DEFAULT '', desc_keywords TEXT DEFAULT '', comment TEXT DEFAULT '', decided_by TEXT, decided_at TEXT);
CREATE INDEX IF NOT EXISTS idx_lad_item ON ladder_decisions (item_id, decided_at);
```
Night copy to Google Sheets: **no**

## `late_marks`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `order_id`, `account`, `item_id`, `created_at`, `marked_at`, `tracked_at`, `days_to_track`
Night copy to Google Sheets: **yes**

## `listing_corrections`
```sql
CREATE TABLE IF NOT EXISTS listing_corrections (task_id TEXT PRIMARY KEY, lister TEXT DEFAULT '', note TEXT DEFAULT '', by_email TEXT DEFAULT '', by_name TEXT DEFAULT '', at TEXT DEFAULT '', resolved_at TEXT DEFAULT '', resolved_by TEXT DEFAULT '', resolved_how TEXT DEFAULT '', draft_link TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `listing_decisions`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `item_id`, `account`, `title`, `price`, `born`, `clock`, `flagged_at`, `status`, `decided_by`, `decided_at`, `assignee`, `note`
Night copy to Google Sheets: **yes**

## `listing_ladder`
```sql
CREATE TABLE IF NOT EXISTS listing_ladder (item_id TEXT PRIMARY KEY, account TEXT, title TEXT DEFAULT '', lister_email TEXT DEFAULT '', go_live_at TEXT, r72_at TEXT, r10_at TEXT, r20_at TEXT, r72_status TEXT DEFAULT '', r10_status TEXT DEFAULT '', r20_status TEXT DEFAULT '', parked TEXT DEFAULT '', video_status TEXT DEFAULT '', video_link TEXT DEFAULT '', final_status TEXT DEFAULT '', final_by TEXT DEFAULT '', final_at TEXT DEFAULT '', final_note TEXT DEFAULT '', created_at TEXT, updated_at TEXT);
```
Night copy to Google Sheets: **no**

## `listing_research`
```sql
CREATE TABLE IF NOT EXISTS listing_research (id INTEGER PRIMARY KEY AUTOINCREMENT, item_id TEXT, account TEXT, kind TEXT, data_json TEXT, changes_note TEXT DEFAULT '', submitted_by TEXT, submitted_at TEXT);
CREATE INDEX IF NOT EXISTS idx_lr_item ON listing_research (item_id, submitted_at);
```
Night copy to Google Sheets: **no**

## `listing_speed_snap`
```sql
CREATE TABLE IF NOT EXISTS listing_speed_snap (day_uk TEXT NOT NULL, days INTEGER NOT NULL, item_id TEXT NOT NULL, account TEXT DEFAULT '', title TEXT DEFAULT '', n INTEGER DEFAULT 0, delivered INTEGER DEFAULT 0, all_by INTEGER DEFAULT 0, tier TEXT DEFAULT '', pct TEXT DEFAULT '', at TEXT DEFAULT '', PRIMARY KEY (day_uk, days, item_id));
CREATE INDEX IF NOT EXISTS idx_lss_days_day ON listing_speed_snap (days, day_uk);
```
Night copy to Google Sheets: **no**

## `metric_snapshots`
```sql
CREATE TABLE IF NOT EXISTS metric_snapshots (metric_id TEXT, scope_key TEXT, value TEXT, unit TEXT, as_of TEXT, computed_at TEXT, provenance TEXT, PRIMARY KEY (metric_id, scope_key, as_of));
```
Night copy to Google Sheets: **no**

## `msg_held`
```sql
CREATE TABLE IF NOT EXISTS msg_held (id INTEGER PRIMARY KEY AUTOINCREMENT, src TEXT DEFAULT '', ref TEXT DEFAULT '', account TEXT DEFAULT '', buyer TEXT DEFAULT '', item_id TEXT DEFAULT '', order_id TEXT DEFAULT '', subject TEXT DEFAULT '', text TEXT DEFAULT '', why TEXT DEFAULT '', status TEXT DEFAULT 'HELD', by TEXT DEFAULT '', at TEXT DEFAULT '', claimed_at TEXT DEFAULT '', done_by TEXT DEFAULT '', done_at TEXT DEFAULT '', done_how TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_msgheld_st ON msg_held (status, at);
```
Night copy to Google Sheets: **no**

## `notif_live`
```sql
CREATE TABLE IF NOT EXISTS notif_live (id INTEGER PRIMARY KEY AUTOINCREMENT, as_id TEXT DEFAULT '', to_email TEXT, from_email TEXT DEFAULT 'system', type TEXT, message TEXT, ref TEXT DEFAULT '', created_at TEXT, read_at TEXT DEFAULT '');
CREATE UNIQUE INDEX IF NOT EXISTS idx_nf_asid ON notif_live (as_id);
CREATE INDEX IF NOT EXISTS idx_nf_me ON notif_live (to_email, read_at);
CREATE INDEX IF NOT EXISTS idx_nf_at ON notif_live (created_at);
CREATE INDEX IF NOT EXISTS idx_nf_ref ON notif_live (ref);
```
Night copy to Google Sheets: **no**

## `notifications`
```sql
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  to_email TEXT NOT NULL, severity TEXT DEFAULT '', title TEXT DEFAULT '',
  body TEXT DEFAULT '', item_id TEXT DEFAULT '', action_url TEXT DEFAULT '',
  day TEXT DEFAULT '', dedupe_key TEXT DEFAULT '', created TEXT DEFAULT '', ack_at TEXT DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_notif_dedupe ON notifications (day, dedupe_key, to_email);
```
Night copy to Google Sheets: **no**

## `notify_queue`
```sql
CREATE TABLE IF NOT EXISTS notify_queue (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  to_addr    TEXT DEFAULT '',
  type       TEXT DEFAULT '',
  message    TEXT DEFAULT '',
  ref        TEXT DEFAULT '',
  created_at TEXT DEFAULT '',
  tries      INTEGER DEFAULT 0
);
```
Night copy to Google Sheets: **no**

## `offers_auto_log`
```sql
CREATE TABLE IF NOT EXISTS offers_auto_log (account TEXT NOT NULL, item_id TEXT NOT NULL, sent_at TEXT NOT NULL, http INTEGER DEFAULT 0, offers INTEGER DEFAULT 0, pct INTEGER DEFAULT 5, buyers TEXT DEFAULT '', error TEXT DEFAULT '', PRIMARY KEY (account, item_id, sent_at));
CREATE INDEX IF NOT EXISTS idx_offers_auto_sent ON offers_auto_log (sent_at);
```
Night copy to Google Sheets: **no**

## `order_book_rows`
```sql
CREATE TABLE IF NOT EXISTS order_book_rows (workbook_id TEXT, tab TEXT, row_no INTEGER, account TEXT DEFAULT '', day TEXT DEFAULT '', order_id TEXT DEFAULT '', tracking TEXT DEFAULT '', status TEXT DEFAULT '', title TEXT DEFAULT '', ali_order TEXT DEFAULT '', cost TEXT DEFAULT '', synced_at TEXT DEFAULT '', PRIMARY KEY (workbook_id, tab, row_no));
ALTER TABLE order_book_rows ADD COLUMN cancelled INTEGER DEFAULT 0;
ALTER TABLE order_book_rows ADD COLUMN mark TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_obr_day ON order_book_rows (day, account);
CREATE INDEX IF NOT EXISTS idx_obr_order ON order_book_rows (order_id);
CREATE INDEX IF NOT EXISTS idx_obr_tracking ON order_book_rows (tracking);
```
Night copy to Google Sheets: **no**

## `order_placed`
```sql
CREATE TABLE IF NOT EXISTS order_placed (order_id TEXT PRIMARY KEY, created_day TEXT DEFAULT '', placed_day TEXT DEFAULT '', placed_at TEXT DEFAULT '', src TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_order_placed_day ON order_placed (placed_day);
```
Night copy to Google Sheets: **no**

## `order_processing`
```sql
CREATE TABLE IF NOT EXISTS order_processing (order_id TEXT PRIMARY KEY, account TEXT, tab TEXT DEFAULT '', cost TEXT DEFAULT '', ali_order TEXT DEFAULT '', email TEXT DEFAULT '', new_ali_link TEXT DEFAULT '', tracking TEXT DEFAULT '', delivery_status TEXT DEFAULT '', sheet_status TEXT DEFAULT '', sheet_reason TEXT DEFAULT '', updated_by TEXT DEFAULT '', updated_at TEXT);
CREATE INDEX IF NOT EXISTS idx_oproc_tracking ON order_processing (tracking);
```
Night copy to Google Sheets: **no**

## `orders`
```sql
CREATE TABLE IF NOT EXISTS orders (
  order_id   TEXT PRIMARY KEY,
  account    TEXT NOT NULL,
  item_id    TEXT DEFAULT '',
  variation  TEXT DEFAULT '',
  sold       REAL DEFAULT 0,
  cost       REAL DEFAULT 0,
  ali_order  TEXT DEFAULT '',
  ali_link   TEXT DEFAULT '',
  tracking   TEXT DEFAULT '',
  courier    TEXT DEFAULT '',
  status     TEXT DEFAULT '',
  buyer      TEXT DEFAULT '',
  created_at TEXT DEFAULT ''
);
ALTER TABLE orders ADD COLUMN refunded_at TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN payment_status TEXT;
ALTER TABLE orders ADD COLUMN cancel_state TEXT;
ALTER TABLE orders ADD COLUMN fh_count INTEGER;
ALTER TABLE orders ADD COLUMN open_seen_at TEXT;
ALTER TABLE orders ADD COLUMN buyer_name TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN qty INTEGER DEFAULT 1;
ALTER TABLE orders ADD COLUMN est_delivery TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN ebay_fees REAL DEFAULT 0;
ALTER TABLE orders ADD COLUMN ship_by TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_orders_refunded_at ON orders (refunded_at);
CREATE INDEX IF NOT EXISTS idx_orders_tracking ON orders (tracking);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_nc ON orders (buyer COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_orders_ali ON orders (ali_order);
CREATE INDEX IF NOT EXISTS idx_orders_item ON orders (item_id, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders (created_at);
CREATE INDEX IF NOT EXISTS idx_orders_account_created ON orders (account, created_at);
```
Night copy to Google Sheets: **yes**

## `perf_snapshot`
```sql
CREATE TABLE IF NOT EXISTS perf_snapshot (id TEXT PRIMARY KEY, blob TEXT, computed_at TEXT, synced_at TEXT);
```
Night copy to Google Sheets: **no**

## `policy_violations`
```sql
CREATE TABLE IF NOT EXISTS policy_violations (pv_id TEXT PRIMARY KEY, msg_id TEXT, account TEXT, received_at TEXT, policy TEXT, subject TEXT, item_id TEXT DEFAULT '', title TEXT DEFAULT '', keywords TEXT DEFAULT '', hunter TEXT DEFAULT '', body_snippet TEXT DEFAULT '', created_at TEXT);
```
Night copy to Google Sheets: **no**

## `portal_config`
```sql
CREATE TABLE IF NOT EXISTS portal_config (key TEXT PRIMARY KEY, value TEXT, updated_at TEXT);
```
Night copy to Google Sheets: **no**

## `price_decisions`
```sql
CREATE TABLE IF NOT EXISTS price_decisions (id INTEGER PRIMARY KEY AUTOINCREMENT, item_id TEXT NOT NULL, account TEXT DEFAULT '', verdict TEXT NOT NULL, note TEXT DEFAULT '', price_now REAL, price_target REAL, segment TEXT DEFAULT '', by_email TEXT DEFAULT '', at TEXT, task_id TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_price_decisions_item ON price_decisions (item_id, id);
```
Night copy to Google Sheets: **no**

## `price_watch`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `item_id`, `account`, `old_cost`, `new_cost`, `sell_price`, `margin_after`, `alerted_at`, `tier`, `acked_by`, `acked_at`, `note`
Night copy to Google Sheets: **no**

## `promo_members`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `account`, `promo_id`, `item_id`, `added_at`, `last_seen` · unique on `account, promo_id, item_id`
Night copy to Google Sheets: **yes**

## `promotions`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `account`, `promo_id`, `name`, `type`, `status`, `start_at`, `end_at`, `discount`, `item_n`, `listing_ids`, `criterion_type`, `rule_json`, `synced_at` · unique on `account, promo_id`
Night copy to Google Sheets: **yes**

## `provenance`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `item_id`, `account`, `hunter_email`, `lister_email`, `hunt_id`, `listed_at`, `rating` · unique on `item_id`
Night copy to Google Sheets: **no**

## `recheck_notes`
```sql
CREATE TABLE IF NOT EXISTS recheck_notes (id INTEGER PRIMARY KEY AUTOINCREMENT, ref_date TEXT, days INTEGER, account TEXT DEFAULT '', order_id TEXT DEFAULT '', status TEXT DEFAULT '', note TEXT DEFAULT '', by_email TEXT, at TEXT);
CREATE INDEX IF NOT EXISTS idx_rcn_ref ON recheck_notes (ref_date, days);
```
Night copy to Google Sheets: **no**

## `recovery_cases`
```sql
CREATE TABLE IF NOT EXISTS recovery_cases (id INTEGER PRIMARY KEY AUTOINCREMENT, account TEXT, order_id TEXT, ali_order TEXT, item_title TEXT, stage TEXT DEFAULT 'OPENED', status TEXT DEFAULT 'OPEN', amount REAL DEFAULT 0, recovered_amount REAL DEFAULT 0, note TEXT DEFAULT '', opened_by TEXT, opened_at TEXT, updated_at TEXT, closed_at TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_rc_status ON recovery_cases (status, account);
```
Night copy to Google Sheets: **no**

## `reports_2h`
```sql
CREATE TABLE IF NOT EXISTS reports_2h (report_id TEXT PRIMARY KEY, email TEXT, role TEXT, shift TEXT, date TEXT, checkpoint TEXT, work_summary TEXT, count_1 TEXT, count_2 TEXT, count_3 TEXT, count_4 TEXT, submitted_at TEXT, flag TEXT, synced_at TEXT);
CREATE INDEX IF NOT EXISTS idx_r2h_email_date ON reports_2h (email, date);
CREATE INDEX IF NOT EXISTS idx_r2h_date ON reports_2h (date);
```
Night copy to Google Sheets: **no**

## `returns_sheet_log`
```sql
CREATE TABLE IF NOT EXISTS returns_sheet_log (case_id TEXT PRIMARY KEY, account TEXT DEFAULT '', order_id TEXT DEFAULT '', tab TEXT DEFAULT '', filed_at TEXT DEFAULT '', filed_row INTEGER DEFAULT 0, filed_note TEXT DEFAULT '', midnight_at TEXT DEFAULT '', midnight_row INTEGER DEFAULT 0, midnight_note TEXT DEFAULT '', last_status TEXT DEFAULT '', error TEXT DEFAULT '', updated_at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `sales_daily`
```sql
CREATE TABLE IF NOT EXISTS sales_daily (
  account TEXT NOT NULL, date TEXT NOT NULL,
  sold REAL DEFAULT 0, oe REAL DEFAULT 0, cost REAL DEFAULT 0, ads REAL DEFAULT 0,
  profit REAL DEFAULT 0,                -- served to PROFIT_ROLES only, stripped at the edge
  PRIMARY KEY (account, date)
);
ALTER TABLE sales_daily ADD COLUMN pri_est INTEGER DEFAULT 0;
```
Night copy to Google Sheets: **yes**

## `security_events`
```sql
CREATE TABLE IF NOT EXISTS security_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  kind       TEXT NOT NULL,            -- 'ip_lockout', and whatever Phase 2 adds
  subject    TEXT NOT NULL DEFAULT '', -- who/what it is about (an email, an account, a job)
  detail     TEXT NOT NULL DEFAULT '', -- one human sentence
  ip         TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS security_events_at ON security_events (created_at);
CREATE INDEX IF NOT EXISTS security_events_kind_at ON security_events (kind, created_at);
```
Night copy to Google Sheets: **no**

## `sessions`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `token`, `email`, `created_at`, `expires_at`, `last_seen`
Night copy to Google Sheets: **no**

## `shadow_hunt_submissions`
```sql
CREATE TABLE IF NOT EXISTS shadow_hunt_submissions (id TEXT PRIMARY KEY, at TEXT, caller TEXT, role TEXT, request_hash TEXT, verdict TEXT, reason TEXT, dup_hunt_id TEXT, dup_owner TEXT, title TEXT, ali_ids TEXT, short_links INTEGER, payload TEXT);
CREATE INDEX IF NOT EXISTS idx_shadow_hunt_at ON shadow_hunt_submissions (at);
```
Night copy to Google Sheets: **no**

## `sheet_rows`
```sql
CREATE TABLE IF NOT EXISTS sheet_rows (workbook_id TEXT, tab TEXT, row_no INTEGER, account TEXT, day_pk TEXT, vals TEXT, row_hash TEXT, synced_at TEXT, PRIMARY KEY (workbook_id, tab, row_no));
CREATE INDEX IF NOT EXISTS ix_sheet_rows_day ON sheet_rows (account, day_pk);
```
Night copy to Google Sheets: **no**

## `sheet_tabs`
```sql
CREATE TABLE IF NOT EXISTS sheet_tabs (workbook_id TEXT, tab TEXT, account TEXT, day_pk TEXT, header_row INTEGER, headers TEXT, last_sync TEXT, PRIMARY KEY (workbook_id, tab));
```
Night copy to Google Sheets: **no**

## `sheet_trackings`
```sql
CREATE TABLE IF NOT EXISTS sheet_trackings (order_id TEXT PRIMARY KEY, tracking TEXT DEFAULT '', account TEXT DEFAULT '', book_id TEXT DEFAULT '', tab TEXT DEFAULT '', status TEXT DEFAULT '', note TEXT DEFAULT '', courier TEXT DEFAULT '', tries INTEGER DEFAULT 0, first_at TEXT, last_at TEXT);
CREATE INDEX IF NOT EXISTS idx_strk_tracking ON sheet_trackings (tracking);
```
Night copy to Google Sheets: **no**

## `signals`
```sql
CREATE TABLE IF NOT EXISTS signals (skey TEXT PRIMARY KEY, account TEXT, type TEXT, date TEXT, item_id TEXT, value TEXT, baseline TEXT, targeted_roles TEXT, owner_email TEXT, card_json TEXT, acknowledged_by TEXT DEFAULT '', updated_at TEXT);
ALTER TABLE signals ADD COLUMN actions_json TEXT DEFAULT '[]';
ALTER TABLE signals ADD COLUMN count_only INTEGER DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_sig_type ON signals (type);
```
Night copy to Google Sheets: **no**

## `sourcing`
```sql
CREATE TABLE IF NOT EXISTS sourcing (item_id TEXT PRIMARY KEY, account TEXT DEFAULT '', s1 TEXT DEFAULT '', s2 TEXT DEFAULT '', s3 TEXT DEFAULT '', updated_by TEXT DEFAULT '', updated_at TEXT);
```
Night copy to Google Sheets: **yes**

## `staff_day`
```sql
CREATE TABLE IF NOT EXISTS staff_day (email TEXT NOT NULL, day TEXT NOT NULL, status TEXT DEFAULT '', arrival TEXT DEFAULT '', minutes_late INTEGER DEFAULT 0, late_reason TEXT DEFAULT '', absence_kind TEXT DEFAULT '', flags_json TEXT DEFAULT '[]', note TEXT DEFAULT '', doc_ids TEXT DEFAULT '', filled_by TEXT DEFAULT '', filled_at TEXT DEFAULT '', source TEXT DEFAULT '', PRIMARY KEY (email, day));
```
Night copy to Google Sheets: **no**

## `staff_doc`
```sql
CREATE TABLE IF NOT EXISTS staff_doc (doc_id TEXT PRIMARY KEY, email TEXT NOT NULL, day TEXT DEFAULT '', kind TEXT DEFAULT '', name TEXT DEFAULT '', mime TEXT DEFAULT '', size INTEGER DEFAULT 0, data TEXT DEFAULT '', note TEXT DEFAULT '', by_email TEXT DEFAULT '', at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `staff_eval`
```sql
CREATE TABLE IF NOT EXISTS staff_eval (email TEXT NOT NULL, week TEXT NOT NULL, date TEXT DEFAULT '', name TEXT DEFAULT '', role TEXT DEFAULT '', filled_by TEXT DEFAULT '', filled_at TEXT DEFAULT '', vals_json TEXT DEFAULT '{}', comments TEXT DEFAULT '', score INTEGER, s_discipline INTEGER, s_work INTEGER, s_attitude INTEGER, PRIMARY KEY (email, week));
```
Night copy to Google Sheets: **no**

## `staff_note`
```sql
CREATE TABLE IF NOT EXISTS staff_note (note_id TEXT PRIMARY KEY, email TEXT NOT NULL, day TEXT DEFAULT '', kind TEXT DEFAULT '', text TEXT DEFAULT '', doc_id TEXT DEFAULT '', by_email TEXT DEFAULT '', at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `staff_reviews`
```sql
CREATE TABLE IF NOT EXISTS staff_reviews (review_id TEXT PRIMARY KEY, email TEXT, week TEXT, rated_by TEXT, behavior TEXT, working TEXT, notes TEXT, created_at TEXT, synced_at TEXT);
CREATE INDEX IF NOT EXISTS idx_sr_email ON staff_reviews (email);
```
Night copy to Google Sheets: **no**

## `supplier_alts`
```sql
CREATE TABLE IF NOT EXISTS supplier_alts (item_id TEXT NOT NULL, pid TEXT NOT NULL, url TEXT DEFAULT '', src TEXT DEFAULT '', title TEXT DEFAULT '', page_exists INTEGER DEFAULT -1, ship_uk INTEGER DEFAULT -1, qty INTEGER DEFAULT -1, price TEXT DEFAULT '', rating REAL DEFAULT 0, reviews INTEGER DEFAULT 0, sold INTEGER DEFAULT 0, sold_plus INTEGER DEFAULT 0, store TEXT DEFAULT '', store_fb REAL DEFAULT 0, choice INTEGER DEFAULT 0, free_ship INTEGER DEFAULT 0, delivery TEXT DEFAULT '', passes INTEGER DEFAULT 0, note TEXT DEFAULT '', found_at TEXT DEFAULT '', picked_at TEXT DEFAULT '', PRIMARY KEY (item_id, pid));
```
Night copy to Google Sheets: **no**

## `supplier_events`
```sql
CREATE TABLE IF NOT EXISTS supplier_events (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT DEFAULT '', item_id TEXT DEFAULT '', slot INTEGER DEFAULT 0, url TEXT DEFAULT '', from_state TEXT DEFAULT '', to_state TEXT DEFAULT '', qty INTEGER DEFAULT -1, by TEXT DEFAULT '', note TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_spe_item ON supplier_events (item_id, at);
```
Night copy to Google Sheets: **no**

## `supplier_items`
```sql
CREATE TABLE IF NOT EXISTS supplier_items (item_id TEXT PRIMARY KEY, account TEXT DEFAULT '', title TEXT DEFAULT '', image TEXT DEFAULT '', status TEXT DEFAULT '', d7 INTEGER DEFAULT 0, d28 INTEGER DEFAULT 0, d90 INTEGER DEFAULT 0, last_sale TEXT DEFAULT '', last_ali_order TEXT DEFAULT '', collected_at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `supplier_links`
```sql
CREATE TABLE IF NOT EXISTS supplier_links (item_id TEXT NOT NULL, slot INTEGER NOT NULL, url TEXT DEFAULT '', pid TEXT DEFAULT '', src TEXT DEFAULT '', state TEXT DEFAULT '', state_since TEXT DEFAULT '', checked_at TEXT DEFAULT '', checks INTEGER DEFAULT 0, gone_runs INTEGER DEFAULT 0, back_at TEXT DEFAULT '', back_slot_note TEXT DEFAULT '', back_qty INTEGER DEFAULT -1, page_title TEXT DEFAULT '', eyes_at TEXT DEFAULT '', eyes_exists INTEGER DEFAULT -1, eyes_ship_uk INTEGER DEFAULT -1, eyes_qty INTEGER DEFAULT -1, eyes_price TEXT DEFAULT '', eyes_note TEXT DEFAULT '', last_error TEXT DEFAULT '', PRIMARY KEY (item_id, slot));
ALTER TABLE supplier_links ADD COLUMN state_by TEXT DEFAULT '';
ALTER TABLE supplier_links ADD COLUMN eyes_meta TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_spl_checked ON supplier_links (checked_at);
```
Night copy to Google Sheets: **no**

## `supplier_reader_runs`
```sql
CREATE TABLE IF NOT EXISTS supplier_reader_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, started TEXT DEFAULT '', ended TEXT DEFAULT '', nread INTEGER DEFAULT 0, filed INTEGER DEFAULT 0, back INTEGER DEFAULT 0, alts INTEGER DEFAULT 0, pages INTEGER DEFAULT 0, paused TEXT DEFAULT '', note TEXT DEFAULT '', version TEXT DEFAULT '', at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `sync_state`
```sql
CREATE TABLE IF NOT EXISTS sync_state (
  job TEXT NOT NULL, account TEXT NOT NULL DEFAULT '',
  cursor TEXT DEFAULT '', last_ok TEXT DEFAULT '', last_error TEXT DEFAULT '',
  PRIMARY KEY (job, account)
);
```
Night copy to Google Sheets: **yes**

## `tasks`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `task_id`, `type`, `account`, `item_id`, `title`, `details`, `comments`, `assigned_by`, `assigned_to`, `priority`, `deadline_pkt`, `status`, `created_at`, `updated_at`, `submitted_at`, `approved_by`, `decided_at`, `synced_at`, `submission_note`, `time_taken_min` · unique on `task_id`
Night copy to Google Sheets: **no**

## `tk_order_addr`
```sql
CREATE TABLE IF NOT EXISTS tk_order_addr (order_id TEXT PRIMARY KEY, postcode TEXT DEFAULT '', town TEXT DEFAULT '', at TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `tk_reply_tpl`
```sql
CREATE TABLE IF NOT EXISTS tk_reply_tpl (kind TEXT NOT NULL, n INTEGER NOT NULL, text TEXT DEFAULT '', by TEXT DEFAULT '', at TEXT DEFAULT '', PRIMARY KEY (kind, n));
ALTER TABLE tk_reply_tpl ADD COLUMN name TEXT DEFAULT '';
```
Night copy to Google Sheets: **no**

## `tool_state`
```sql
CREATE TABLE IF NOT EXISTS tool_state (tool TEXT, email TEXT, k TEXT, v TEXT, updated_at TEXT, PRIMARY KEY (tool, email, k));
```
Night copy to Google Sheets: **no**

## `track_notify`
```sql
CREATE TABLE IF NOT EXISTS track_notify (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id TEXT DEFAULT '', account TEXT DEFAULT '', buyer TEXT DEFAULT '', item_id TEXT DEFAULT '', opt INTEGER DEFAULT 0, text TEXT DEFAULT '', status TEXT DEFAULT '', detail TEXT DEFAULT '', by TEXT DEFAULT '', at TEXT DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_tn_order ON track_notify (order_id);
```
Night copy to Google Sheets: **no**

## `track_trace`
```sql
CREATE TABLE IF NOT EXISTS track_trace (tracking TEXT PRIMARY KEY, order_id TEXT DEFAULT '', account TEXT DEFAULT '', order_day TEXT DEFAULT '', courier TEXT DEFAULT '', source TEXT DEFAULT '', status TEXT DEFAULT '', status_desc TEXT DEFAULT '', stage TEXT DEFAULT '', stage_at TEXT DEFAULT '', flag TEXT DEFAULT '', flag_desc TEXT DEFAULT '', latest_desc TEXT DEFAULT '', latest_at TEXT DEFAULT '', latest_code TEXT DEFAULT '', first_scan_at TEXT DEFAULT '', left_china_at TEXT DEFAULT '', arrived_uk_at TEXT DEFAULT '', customs_in_at TEXT DEFAULT '', customs_out_at TEXT DEFAULT '', national_at TEXT DEFAULT '', local_at TEXT DEFAULT '', ofd_at TEXT DEFAULT '', delivered_at TEXT DEFAULT '', events_n INTEGER DEFAULT 0, events TEXT DEFAULT '', checks INTEGER DEFAULT 0, first_checked_at TEXT DEFAULT '', last_checked_at TEXT DEFAULT '', changed_at TEXT DEFAULT '', next_due_at TEXT DEFAULT '', closed INTEGER DEFAULT 0, dest TEXT DEFAULT '', last_error TEXT DEFAULT '');
ALTER TABLE track_trace ADD COLUMN dest_cp TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_tt_due ON track_trace (closed, next_due_at);
CREATE INDEX IF NOT EXISTS idx_tt_day ON track_trace (order_day, account);
CREATE INDEX IF NOT EXISTS idx_tt_order ON track_trace (order_id);
```
Night copy to Google Sheets: **no**

## `track_trace_runs`
```sql
CREATE TABLE IF NOT EXISTS track_trace_runs (at TEXT PRIMARY KEY, picked INTEGER DEFAULT 0, answered INTEGER DEFAULT 0, changed INTEGER DEFAULT 0, delivered INTEGER DEFAULT 0, errors INTEGER DEFAULT 0, enrolled INTEGER DEFAULT 0, ms INTEGER DEFAULT 0, by TEXT DEFAULT '', note TEXT DEFAULT '');
```
Night copy to Google Sheets: **no**

## `tracking_inbox`
```sql
CREATE TABLE IF NOT EXISTS tracking_inbox (ali_order TEXT NOT NULL, tracking TEXT NOT NULL, ae_account TEXT DEFAULT '', carrier TEXT DEFAULT '', ship_date TEXT DEFAULT '', source TEXT DEFAULT '', status TEXT DEFAULT 'NEW', note TEXT DEFAULT '', order_id TEXT DEFAULT '', account TEXT DEFAULT '', attempts INTEGER DEFAULT 0, received_at TEXT, updated_at TEXT, pushed_at TEXT DEFAULT '', PRIMARY KEY (ali_order, tracking));
CREATE INDEX IF NOT EXISTS idx_tfi_status ON tracking_inbox (status, received_at);
CREATE INDEX IF NOT EXISTS idx_tfi_tracking ON tracking_inbox (tracking);
```
Night copy to Google Sheets: **no**

## `tracking_pulls`
```sql
CREATE TABLE IF NOT EXISTS tracking_pulls (ali_order TEXT PRIMARY KEY, last_checked_at TEXT, checks INTEGER DEFAULT 0, last_result TEXT DEFAULT '', not_mine TEXT DEFAULT '', updated_at TEXT);
```
Night copy to Google Sheets: **no**

## `trackings`
```sql
CREATE TABLE IF NOT EXISTS trackings (
  order_id        TEXT PRIMARY KEY,
  tracking        TEXT DEFAULT '',
  courier_ebay    TEXT DEFAULT '',
  pushed_at       TEXT DEFAULT '',
  push_status     TEXT DEFAULT ''
);
```
Night copy to Google Sheets: **yes**

## `traffic_clock_baseline`
```sql
CREATE TABLE IF NOT EXISTS traffic_clock_baseline (account TEXT NOT NULL, date TEXT NOT NULL, impressions INTEGER DEFAULT 0, views INTEGER DEFAULT 0, transactions INTEGER DEFAULT 0, baseline_hour INTEGER, readings INTEGER DEFAULT 0, first_at TEXT, last_at TEXT, PRIMARY KEY (account, date));
CREATE INDEX IF NOT EXISTS idx_traffic_clock_baseline_date ON traffic_clock_baseline (date);
```
Night copy to Google Sheets: **no**

## `traffic_daily`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `account`, `date`, `impressions`, `views`, `transactions`, `ctr`, `cvr` · unique on `account, date`
Night copy to Google Sheets: **yes**

## `traffic_hour`
```sql
CREATE TABLE IF NOT EXISTS traffic_hour (account TEXT NOT NULL, date TEXT NOT NULL, hour INTEGER NOT NULL, impressions INTEGER DEFAULT 0, views INTEGER DEFAULT 0, transactions INTEGER DEFAULT 0, samples INTEGER DEFAULT 0, updated_at TEXT, PRIMARY KEY (account, date, hour));
CREATE INDEX IF NOT EXISTS idx_traffic_hour_date ON traffic_hour (date);
```
Night copy to Google Sheets: **no**

## `traffic_listing`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `account`, `item_id`, `range_days`, `impressions`, `views`, `transactions`, `updated_at` · unique on `account, item_id, range_days`
Night copy to Google Sheets: **no**

## `traffic_quota`
```sql
CREATE TABLE IF NOT EXISTS traffic_quota (account TEXT PRIMARY KEY, call_limit INTEGER, remaining INTEGER, reset_at TEXT, window_sec INTEGER, read_at TEXT, last_call_at TEXT, note TEXT);
```
Night copy to Google Sheets: **no**

## `users`
```sql
CREATE TABLE IF NOT EXISTS users (
  email    TEXT PRIMARY KEY,
  name     TEXT DEFAULT '',
  role     TEXT DEFAULT '',
  status   TEXT DEFAULT '',
  modules  TEXT DEFAULT '',
  tools    TEXT DEFAULT '',
  super    INTEGER DEFAULT 0
);
ALTER TABLE users ADD COLUMN shift TEXT;
ALTER TABLE users ADD COLUMN checkpoints TEXT;
ALTER TABLE users ADD COLUMN working_days TEXT;
ALTER TABLE users ADD COLUMN accounts TEXT;
ALTER TABLE users ADD COLUMN shift_start TEXT;
```
Night copy to Google Sheets: **yes**

## `users_snapshot`
*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*
Columns: `email`, `role`, `status`, `super`, `snapped_at` · unique on `email`
Night copy to Google Sheets: **yes**

## `validation_runs`
```sql
CREATE TABLE IF NOT EXISTS validation_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, metric_id TEXT, scope_key TEXT, ran_at TEXT, shown TEXT, recomputed TEXT, delta TEXT, status TEXT, method TEXT, evidence TEXT, next_run_at TEXT);
CREATE INDEX IF NOT EXISTS ix_validation_metric ON validation_runs (metric_id, ran_at);
```
Night copy to Google Sheets: **no**

## `violations`
```sql
CREATE TABLE IF NOT EXISTS violations (
  id INTEGER PRIMARY KEY AUTOINCREMENT, account TEXT NOT NULL, item_id TEXT DEFAULT '',
  type TEXT DEFAULT '', text TEXT DEFAULT '', at TEXT DEFAULT '', ack_by TEXT DEFAULT ''
);
```
Night copy to Google Sheets: **yes**


# Part C — The clock, 35 slots (UTC)

- `*/5 * * * *` → orderSync, adsSync, cpcAudit, openSync, ttBoardWarm
- `4-59/5 * * * *` → trackingTrace, trafficNow, adtoolPagesWarm
- `*/2 * * * *` → csLiveWatch, adsIntraday, adsItemsWatched, ttListingWarm, csRefundBoxTick
- `*/15 * * * *` → reportsRelayToSheet, adsItemsNet, adsReportPoll, statusRefresh, markEndedListings, violationsSync, sleepWatch, trackingBackfill, truthTier1, signalReeval, ladderWatch, trackingInboxRetry, goliveCentralFill, huntSourcingFill, supplierLinkWatch
- `1-59/15 * * * *` → adtoolPeakSwitch
- `4-59/10 * * * *` → offersAutoTick
- `1-59/5 * * * *` → adtoolPricePulse
- `0 * * * *` → adtoolPeakPlan, listerTopUp, financeSync, csSync, returnsSheetFeed, csAutoWatch, stockWatch, lateDeliveryWatch, truthTier3Gate, standardsSync
- `1 * * * *` → csStepInCron
- `3 * * * *` → csStepInCron
- `2-59/5 * * * *` → autoMsgScan, autoMsgSend
- `30 * * * *` → cpcRevisionWatch, standardsSync, processWatch, csRefundBoxCron
- `33 * * * *` → alertAckWatch, uncampaignedDigest, darkAccountWatch
- `32 * * * *` → supplierLinkFill, noSupplierScan, nightlyCatchup
- `40 * * * *` → listingSync, trafficSync
- `50 * * * *` → marketingSync, feedbackSync, alertsPull, policyScan, adtoolWarmRide
- `20 * * * *` → adtoolRollups, trafficQuota
- `43 * * * *` → adtoolRollupsCatchup, adsReportKick
- `25 * * * *` → adtoolAlerts, adtoolVideoSweep
- `20 5 * * *` → adtoolTruth, adtoolProfiles, adtoolForecast, adtoolReport, adtoolRoas
- `55 5 * * *` → adtoolDecisionScore, adtoolDecisions, adtoolCarry, adtoolAnalyst, adtoolApplyPreflight, adtoolApply
- `30 23 * * *` → adtoolDecisionsBoundary, adtoolPeakPlan
- `5 0 * * *` → adtoolResume, adtoolPeakNewListings
- `59 20,21 * * *` → adtoolPpcNight
- `1-29/2 21,22 * * *` → adtoolPpcNight
- `1-41/2,45-59/2 * * * *` → adtoolPpcTick
- `11 21,22 * * *` → adtoolPpcDayReport
- `1-29/2 6,7 * * *` → adtoolPpcDawn
- `14-44/30 * * * *` → adtoolKwLadder
- `0-58/2 * * * *` → orderCostsFast
- `37 * * * *` → adtoolPpcHourly
- `5-59/15 * * * *` → trackingTrace, signalsPull
- `8-59/15 * * * *` → adsItems
- `10 2 * * *` → rollups, backup, adsReportKick, standardsSync, itemStats, truthAlertSweep, selfTestJob, securitySweep
- `13 * * * *` → hiScan, hiTrack

## Every job

### adsIntraday
Slots (UTC): `*/2 * * * *` · engine/worker.js:30552

---- THE CADENCE GATE (owner, 10 Nov: "that system should get updated every 2 minutes") ------- The slot offers a turn every two minutes all day; this decides whether to take it. Inside the peak envelope every turn is taken, because the spend rule below judges on the newest reading and a rule that acts on a quarter-hour-old figure is not the rule the owner asked for. Outside it the turn is taken only once the newest sample is as old as the spacing a manager has set, so the quiet hours cost eBay no more calls than they did on the five-minute slot this job came off. THE ENVELOPE IS THE TYPED HOURS AND NOTHING WIDER: the union of the hours of the rows set to switch themselves, with a minute either side of each boundary so the reading that decides the opening hour is already in hand when the hour turns. Nothing armed, no envelope, and the quiet spacing stands all day, which is exactly how …

Tables: accounts, ad_report_tasks, ads_today, adtool_ads_intraday, adtool_apply_log, adtool_cpc_blacklist, adtool_intraday_latest, adtool_intraday_ticks, adtool_listing_today, adtool_number_register, adtool_orders, adtool_peak_items, adtool_peak_rerun, adtool_peak_rerun_sent, adtool_peak_stops, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, alert_log, audit, items_api, orders, portal_config, sync_state, users

eBay: `/sell/marketing/v1/ad_report/`, `/sell/marketing/v1/ad_report_task`, `/sell/marketing/v1/ad_report_task/`

### adsItems
Slots (UTC): `8-59/15 * * * *` · engine/worker.js:5843

one budget for the whole tick, closed over by every account below

Tables: accounts, ads_daily, adtool_ads_daily, adtool_campaign_ad_events, alert_log, campaign_ads, campaign_events, campaigns, cpc_live_events, dup_state, items_api, keyword_tasks, portal_config, sync_state

eBay: `/sell/marketing/v1/ad_campaign/`

### adsItemsNet
Slots (UTC): `*/15 * * * *` · engine/worker.js:6128

══ THE TWO-MINUTE RE-READ OF A WATCHED ACCOUNT (owner, 14 Nov 2026) ═══════════════════════════ Rides the sampler's own two-minute slot, SECOND and never first: the sampler ahead of it can pause an ad on eBay and must never be the job a packed slot starves, while this one only reads. runJob's per-name lease is THE ONE LOCK, so a pass still in flight when the next turn comes round is never doubled. It reads the SAME way the hourly pass does, through adsItemsAccount, with its own budget: the per-tick ceiling, the clock, and whatever is left of the day's allowance, whichever is smallest. The repair pass and the duplicate sweep stay with the hourly pass: both cost more eBay calls or more D1 work than a two-minute turn should, and neither is what a person watching one account for live changes is waiting on. Past the daily cap it stops and writes down that it has, which is the same figure the …

Tables: accounts, ads_daily, adtool_ads_daily, alert_log, campaign_ads, campaign_events, campaigns, cpc_live_events, dup_state, items_api, keyword_tasks, portal_config, sync_state

### adsItemsWatched
Slots (UTC): `*/2 * * * *` · engine/worker.js:6171

NOBODY IS LOOKING: not one call, not one query more. This is the whole reason the fast re-read can afford to be fast at all.

Tables: accounts, ads_daily, adtool_ads_daily, adtool_campaign_ad_events, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_today, adtool_number_register, adtool_peak_items, adtool_peak_schedule, alert_log, campaign_ads, campaign_events, campaigns, cpc_live_events, dup_state, items_api, keyword_tasks, portal_config, sync_state

eBay: `/sell/marketing/v1/ad_campaign/`

### adsReportKick
Slots (UTC): `43 * * * *`, `10 2 * * *` · engine/worker.js:31671

THE 429 RULE (11 Nov 2026). eBay answered this call with HTTP 429 on all eight accounts at 02:10 on the 11th and the whole of 10 November went unfiled. A refusal is not a fault to retry inside the run — a second ask a second later is the same ask — so THE ACCOUNT IS SKIPPED FOR THIS RUN AND THE NOTE SAYS SO, and the next hourly turn asks again. It is a skip and not an error on purpose: an error row would read as something broken, and nothing here is.

Tables: accounts, ad_report_tasks, adtool_fixture, adtool_number_register, campaigns, portal_config, sync_state

eBay: `/sell/marketing/v1/ad_report_metadata/listing_performance_report`, `/sell/marketing/v1/ad_report_task`

### adsReportPoll
Slots (UTC): `*/15 * * * *` · engine/worker.js:31843

(no note in the source)

Tables: accounts, ad_report_tasks, ads_daily, adtool_ads_daily, adtool_ads_daily_vintage, portal_config, sales_daily, sync_state

eBay: `/sell/marketing/v1/ad_report/`, `/sell/marketing/v1/ad_report_metadata/listing_performance_report`, `/sell/marketing/v1/ad_report_task`, `/sell/marketing/v1/ad_report_task/`

### adsSync
Slots (UTC): `*/5 * * * *` · engine/worker.js:4892

Campaign watcher (V2 req 4/21/22, campaign level): every 5 minutes the live campaign list is diffed against the last snapshot — created, ended, paused, reactivated, renamed, budget moved. The honesty rule is structural here: the API never says WHO changed anything, so the message says "on eBay" and only the portal's own edits ever carry a name. Item-level membership and duplicate-ACTIVE detection ride adsItemsTick below (rolling per-account, subrequest budget).

Tables: accounts, adtool_campaign_ad_events, adtool_campaign_archive, adtool_number_register, campaign_ads, campaign_events, campaigns, portal_config, sync_state

eBay: `/sell/marketing/v1/ad_campaign`

### adtoolAlerts
Slots (UTC): `25 * * * *` · engine/worker.js:15810

---- alerts job (hourly :25) ----

Tables: ad_report_tasks, ads_daily, adtool_ads_daily, adtool_alert_rules, adtool_alerts, adtool_apply_log, adtool_campaign_archive, adtool_cap_days, adtool_fixture, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listings, adtool_number_register, adtool_peak_items, adtool_peak_schedule, adtool_regimes, adtool_stage_events, campaign_ads, campaign_events, campaigns, portal_config, users, validation_runs

### adtoolAnalyst
Slots (UTC): `55 5 * * *` · engine/worker.js:17207

(no note in the source)

Tables: adtool_analyst_calls, adtool_jobs, adtool_narratives, adtool_number_register, adtool_profiles, adtool_reports, adtool_roas, adtool_stages, portal_config, sync_state, validation_runs

### adtoolApply
Slots (UTC): `55 5 * * *` · engine/worker.js:17413

The only job in the tool that can write to eBay. It writes nothing unless an account's own switch is on.

Tables: accounts, adtool_apply_log, adtool_cpc_blacklist, adtool_decisions, adtool_jobs, adtool_number_register, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, audit, campaign_ads, campaigns, items_api, portal_config

### adtoolApplyPreflight
Slots (UTC): `55 5 * * *` · engine/worker.js:17384

READ-ONLY. Confirms the live shape of the endpoints Phase 8 would use, per account, without writing. It runs in the morning chain so a switch is never blocked on it, and re-checks an account at most weekly.

Tables: accounts, adtool_jobs, adtool_number_register, campaigns, portal_config, sync_state

### adtoolCarry
Slots (UTC): `55 5 * * *` · engine/worker.js:17038

(no note in the source)

Tables: adtool_carry, adtool_jobs, adtool_listing_day, adtool_listings, adtool_number_register, portal_config

### adtoolDecisionScore
Slots (UTC): `55 5 * * *` · engine/worker.js:16997

every decision of the last 10 days not yet FINALLY scored — never scored, or scored while the day's law profit was still provisional (an unpriced order on the day, or the day's ads report not yet in, so cpc_spend read 0). The same 10-day window the nightly re-roll rewrites listing_day over; the UPDATE is idempotent, so a day is re-scored on later runs until its figure is final.

Tables: ad_report_tasks, adtool_decisions, adtool_jobs, adtool_listing_day, adtool_number_register, adtool_rule_scores, portal_config, users, validation_runs

### adtoolDecisions
Slots (UTC): `55 5 * * *` · engine/worker.js:16917

the boundary batch decides for the report day that is starting; the morning batch for today

Tables: ad_report_tasks, adtool_ads_intraday, adtool_cap_days, adtool_decisions, adtool_descriptors, adtool_jobs, adtool_listing_day, adtool_listings, adtool_number_register, adtool_orders, adtool_profiles, adtool_rule_scores, adtool_stages, campaign_ads, campaigns, portal_config, users

### adtoolDecisionsBoundary
Slots (UTC): `30 23 * * *` · engine/worker.js:16956

(no note in the source)

Tables: ad_report_tasks, adtool_ads_intraday, adtool_cap_days, adtool_decisions, adtool_descriptors, adtool_jobs, adtool_listing_day, adtool_listings, adtool_number_register, adtool_orders, adtool_profiles, adtool_rule_scores, adtool_stages, campaign_ads, campaigns, portal_config, users

### adtoolForecast
Slots (UTC): `20 5 * * *` · engine/worker.js:15478

calendar-filled series from the listing's first day in the window

Tables: adtool_forecast, adtool_jobs, adtool_listing_day, adtool_listings, adtool_model_scores, adtool_number_register, adtool_profiles, portal_config, validation_runs

### adtoolKwLadder
Slots (UTC): `14-44/30 * * * *` · engine/worker.js:29885

slot 14-44/30: finishes what is pending (poll → judge → send) and files a fresh keyword report when the last one is older than kw_pull_every_hours; only between kw_run_from_hour and kw_run_to_hour UK, only with Rule 18 on

Tables: accounts, ad_report_tasks, adtool_ads_daily, adtool_apply_log, adtool_jobs, adtool_kw_steps, adtool_kw_week, adtool_ppc_events, adtool_ppc_items, adtool_ppc_protect, audit, campaign_ads, campaigns, portal_config, sync_state

### adtoolPagesWarm
Slots (UTC): `4-59/5 * * * *` · engine/worker.js:20410

no record of reads: nothing is warmed this tick

Tables: sync_state

### adtoolPeakNewListings
Slots (UTC): `5 0 * * *` · engine/worker.js:17531

24 Dec (owner): the new listing's first campaign is built by the revision agent on relevant keywords and runs all day — no Morning peak row, no Smart campaign. The old path stays one config word away (adtool_ppc_launch_mode = smart).

Tables: accounts, adtool_cpc_blacklist, adtool_jobs, adtool_peak_items, adtool_peak_own_campaigns, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, adtool_ppc_revisions, audit, campaign_ads, campaigns, items_api, portal_config, users

eBay: `/sell/marketing/v1/ad_campaign`, `/sell/marketing/v1/ad_campaign/`, `/sell/marketing/v1/ad_campaign/get_campaign_by_name`

### adtoolPeakPlan
Slots (UTC): `0 * * * *`, `30 23 * * *` · engine/worker.js:26625

THE PLANNER (owner's brief, 31 Oct, §3). It writes the next day's schedule for every listing on the peak list that switches itself, and at a cut between two parts of the day it works out the rest of TODAY again for the listings the drift check flagged that day. It sends nothing. Everything it writes is a wanted state in a table, and the only thing that ever leaves this worker is the quarter-hourly switch below, under the gate it has always had.

Tables: adtool_jobs, adtool_listing_hour, adtool_peak_items, adtool_peak_schedule, adtool_regimes, portal_config

### adtoolPeakSwitch
Slots (UTC): `1-59/15 * * * *` · engine/worker.js:26760

The second job in the tool that can write to eBay, and it writes nothing unless an account's own switch is on. Everything about how it sends is adtoolApply's: the same switch key, the same log table, the same endpoint, the same undo.

Tables: accounts, adtool_apply_log, adtool_cpc_blacklist, adtool_jobs, adtool_number_register, adtool_peak_items, adtool_peak_rerun, adtool_peak_schedule, adtool_peak_stops, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, audit, portal_config

### adtoolPpcDawn
Slots (UTC): `1-29/2 6,7 * * *` · engine/worker.js:29458

07:01 UK and the continuations at 07:03 … 07:29 (the slot fires in both UTC hours it can fall on); a run with nothing to do leaves no trace

Tables: adtool_apply_log, adtool_cpc_blacklist, adtool_jobs, adtool_number_register, adtool_peak_items, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, audit, campaign_ads, portal_config, sync_state

eBay: `/sell/marketing/v1/ad_campaign/`

### adtoolPpcDayReport
Slots (UTC): `11 21,22 * * *` · engine/worker.js:30426

22:11 UK, after the night job: the slot fires at both UTC hours it can fall on; only the 22:xx UK one composes

Tables: adtool_ads_intraday, adtool_apply_log, adtool_intraday_latest, adtool_jobs, adtool_orders, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_reports, adtool_ppc_revisions, items_api, orders, portal_config, users

### adtoolPpcHourly
Slots (UTC): `37 * * * *` · engine/worker.js:29605

---- THE DRY RUN (the owner's ask: one day, rule by rule, item by item; nothing sent, nothing written) ---

Tables: adtool_apply_log, adtool_jobs, adtool_orders, adtool_peak_items, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, audit, campaign_ads, campaigns, items_api, portal_config, sync_state

### adtoolPpcNight
Slots (UTC): `59 20,21 * * *`, `1-29/2 21,22 * * *` · engine/worker.js:29326

21:59 UK opens the night (the slot fires at 20:59 and 21:59 UTC so one of them is 21:59 UK in winter and in summer); the continuations at 22:01 … 22:29 UK finish what the budget left owed, and do nothing when nothing is owed

Tables: adtool_apply_log, adtool_jobs, adtool_peak_items, adtool_ppc_events, adtool_ppc_night, adtool_ppc_protect, audit, campaign_ads, campaigns, items_api, portal_config, sync_state

### adtoolPpcTick
Slots (UTC): `1-41/2,45-59/2 * * * *` · engine/worker.js:29215

---- the by-hand run of the tick, for the job registry -----------------------------------------------

Tables: ads_daily, adtool_ads_daily, adtool_ads_intraday, adtool_apply_log, adtool_cpc_blacklist, adtool_intraday_latest, adtool_intraday_ticks, adtool_jobs, adtool_orders, adtool_peak_items, adtool_peak_stops, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, adtool_ppc_revisions, audit, campaign_ads, campaigns, items_api, orders, portal_config, sync_state, users

### adtoolPricePulse
Slots (UTC): `1-59/5 * * * *` · engine/worker.js:52700

THE OWNER'S TWO TRIGGERS, on one five-minute clock. Trigger one is the evening cut for tonight's quarter of the wheel; trigger two is the re-add twenty minutes after any price move; the morning restore and its own re-add are the same pair run the other way. In this build every one of them is a row stamped in adtool_pulse_plan and NOTHING leaves the worker.

Tables: accounts, adtool_apply_log, adtool_jobs, adtool_listing_day, adtool_number_register, adtool_pulse_plan, portal_config, promo_members, promotions

eBay: `/sell/marketing/v1/ad_campaign/`, `/ws/api.dll`, `Trading ReviseFixedPriceItem`

### adtoolProfiles
Slots (UTC): `20 5 * * *` · engine/worker.js:14891

(no note in the source)

Tables: adtool_descriptors, adtool_fixture, adtool_jobs, adtool_listing_day, adtool_listing_week, adtool_listings, adtool_number_register, adtool_orders, adtool_profiles, adtool_regimes, adtool_stage_events, adtool_stages, campaign_ads, campaigns, portal_config, validation_runs

### adtoolReport
Slots (UTC): `20 5 * * *` · engine/worker.js:16091

Build the most recent of the last four report days that still needs it — missing, or frozen on a partial delivery. It was hard-wired to yesterday, so the moment a bad day stopped being yesterday nothing would ever build it again: deleting the £39.01 sliver for 22 Sep would have left that day with no report at all. One day per run; the hourly slot clears any backlog, and a day eBay has not delivered at all is simply skipped until it lands.

Tables: adtool_ads_intraday, adtool_alerts, adtool_apply_log, adtool_campaign_ad_events, adtool_cap_days, adtool_decisions, adtool_jobs, adtool_listing_day, adtool_listing_hour, adtool_listings, adtool_number_register, adtool_profiles, adtool_reports, campaign_ads, campaigns, items_api, portal_config, users, validation_runs

### adtoolResume
Slots (UTC): `5 0 * * *` · engine/worker.js:17761

R1 pauses are for one day: resume anything paused yesterday by an R1 decision — at 00:05 UK, or, while Rule 16 keeps every CPC ad paused through the night (owner, 23 Dec), from the dawn run after the restore (opts.fromDawn) so nothing comes back into the night

Tables: accounts, adtool_apply_log, adtool_cpc_blacklist, adtool_jobs, adtool_number_register, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, portal_config

### adtoolRoas
Slots (UTC): `20 5 * * *` · engine/worker.js:16205

(no note in the source)

Tables: adtool_jobs, adtool_listing_day, adtool_listings, adtool_number_register, adtool_profiles, adtool_roas, portal_config

### adtoolRollups
Slots (UTC): `20 * * * *` · engine/worker.js:12226

THE HOURLY SLOT: today and yesterday, and nothing that could be behind them (item 1).

Tables: accounts, ad_report_tasks, ads_daily, adtool_ads_intraday, adtool_alerts, adtool_apply_log, adtool_campaign_ad_events, adtool_cap_days, adtool_decisions, adtool_descriptors, adtool_fixture, adtool_forecast, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_hour, adtool_listing_month, adtool_listing_slot, adtool_listing_week, adtool_listings, adtool_model_scores, adtool_number_register, adtool_orders, adtool_overrides, adtool_price_day, adtool_profiles, adtool_regimes, adtool_reports, adtool_roas, adtool_rule_scores, adtool_scope_day, adtool_scope_hour, adtool_stage_events, adtool_stages, campaign_ads, campaigns, items_api, items_facts, orders, portal_config, sheet_rows, sync_state, validation_runs

### adtoolRollupsCatchup
Slots (UTC): `43 * * * *` · engine/worker.js:12230

THE CATCH-UP SLOT, ITS OWN INVOCATION AND ITS OWN BUDGET: the week and month sums, the listing facts, the days that are behind, the day before yesterday, the tail round, the history rebuild and the morning outputs. None of it is ever asked to fit in what today has left over.

Tables: accounts, ad_report_tasks, ads_daily, adtool_ads_intraday, adtool_alerts, adtool_apply_log, adtool_campaign_ad_events, adtool_cap_days, adtool_decisions, adtool_descriptors, adtool_fixture, adtool_forecast, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_hour, adtool_listing_month, adtool_listing_slot, adtool_listing_week, adtool_listings, adtool_model_scores, adtool_number_register, adtool_orders, adtool_overrides, adtool_price_day, adtool_profiles, adtool_regimes, adtool_reports, adtool_roas, adtool_rule_scores, adtool_scope_day, adtool_scope_hour, adtool_stage_events, adtool_stages, campaign_ads, campaigns, items_api, items_facts, orders, portal_config, sheet_rows, sync_state, validation_runs

### adtoolTruth
Slots (UTC): `20 5 * * *` · engine/worker.js:12913

the profit-vs-sheet gate runs first and on its own, so it is never stranded behind the fixture check's early return; it writes its own rows and only reports its verdict here

Tables: ads_daily, adtool_fixture, adtool_intraday_ticks, adtool_jobs, adtool_listings, adtool_number_register, orders, portal_config, sheet_rows, sync_state, validation_runs

### adtoolVideoSweep
Slots (UTC): `25 * * * *` · engine/worker.js:27592

THE SWEEP. eBay's own answer to "does this listing carry a video", asked listing by listing on the hourly slot, active listings first and longest-unchecked first, so the whole live fleet is asked about within a day and asked again a week after it was last asked. IT RIDES LAST IN ITS SLOT and carries its own ceiling and its own clock. Every job in a slot shares one invocation's subrequest budget, and this is the only job in that slot that fetches anything, so the cap and the deadline are what keep it from eating the budget of the job ahead of it. In the steady state it asks about roughly the fleet divided by seven days of hours, which is a handful an hour; the cap only bites on the first day, when nothing has ever been checked. 31 OCT: THE READS GO OUT IN SLICES, not one after another. Asked singly the clock bought about thirty-nine listings a run, so the first pass over the fleet would …

Tables: accounts, adtool_jobs, adtool_listing_video, items_api, listing_ladder, portal_config, sync_state

eBay: `/commerce/media/v1_beta/video/`, `/ws/api.dll`, `Trading GetItem`

### adtoolWarmRide
Slots (UTC): `50 * * * *` · engine/worker.js:20441

the :50 second chance — a rollup that overran its cap skips the tail warm, so this rides the marketing slot and warms only when nothing warmed in the last 40 minutes

Tables: sync_state

### alertAckWatch
Slots (UTC): `33 * * * *` · engine/worker.js:4464

Open alerts past their SLA escalate to Management once each. Strict money alerts breach at 2 hours; everything else gets a 6-hour grace so the mail does not become noise. The escalation is itself a letter (ref engine:acksla:<id>) so it never re-escalates and never files twice.

Tables: alert_log, users

### alertsPull
Slots (UTC): `50 * * * *` · engine/worker.js:4614

The Alerts-centre counters stay hourly (owner, 5 Sept) — split out of signalsPull when signals moved to the quarter-hour trigger, so the alerts refresh is not run four times as often.

### autoMsgScan
Slots (UTC): `2-59/5 * * * *` · engine/worker.js:10393

12 Sept (owner: "3D Sellers sent at the perfect time no matter how many orders"): this scan used to re-issue ~600 sequential INSERT OR IGNORE writes per tick for rows already queued, taking 3-6 minutes per run — and the sender runs AFTER it in the same tick, so every message waited behind that crawl. Now the refs already in the queue are loaded ONCE per account, known refs are skipped in memory, and the few genuinely new rows go in as one batch. The scan is seconds, so the sender starts at once.

Tables: accounts, alert_log, auto_msgs, automsg_queue, buyer_messages, cases, items_api, orders, portal_config, sync_state, trackings

eBay: `/ws/api.dll`, `Trading GetFeedback`

### autoMsgSend
Slots (UTC): `2-59/5 * * * *` · engine/worker.js:10553

Live is a CONFIG row now (portal_config.automsg_live = 'on'), so arming and the kill switch are one D1 write — no worker redeploy. The env var still forces-on for emergencies.

Tables: accounts, auto_msgs, automsg_queue, orders, portal_config

eBay: `/post-order/v2/inquiry/`, `/post-order/v2/return/`, `/ws/api.dll`, `Trading AddMemberMessageAAQToPartner`

### backup
Slots (UTC): `10 2 * * *` · engine/worker.js:32901

---------------- actions ----------------

### cpcAudit
Slots (UTC): `*/5 * * * *` · engine/worker.js:32813

THE DAY AS A RANGE AND NOT A date() (6 Nov). This guard is asked once per candidate listing on every five-minute tick — about 530 times an hour — and `date(at)` is a function of the column, so no index could answer it and each ask walked all 12,500 campaign events: 6.7 million rows an hour, the second biggest read in the night's bill. `at` is written by every writer of this table as datetime('now'), which is 'YYYY-MM-DD HH:MM:SS' in UTC, so `at >= date('now') AND at < date('now', '+1 day')` is the SAME SET OF ROWS — the same UTC day, by the lexical comparison this file uses on dates everywhere else — and it rides idx_campev_item_rule's own third column. A row with a blank or missing `at` matched neither form. Nothing about which listings are reported, or how often, moves.

Tables: alert_log, campaign_events, items_api, items_facts, portal_config, users

### cpcRevisionWatch
Slots (UTC): `30 * * * *` · engine/worker.js:4432

R7-6 (Hasib): "72h CPC revision alert to the listing manager". The Day-0 dummy becomes the real competitor-based listing at +72h, when its CPC must be set/revised. An item that has passed 72 hours and still sits in NO campaign missed that step — alert the Listing Manager and the Advertising Manager, once per item (alert_log's ref dedupe is the guard).

Tables: alert_log, campaign_ads, items_api, users

### csAutoWatch
Slots (UTC): `0 * * * *` · engine/worker.js:9844

(no note in the source)

Tables: audit, cases, cs_auto, cs_auto_runs, engine_config, items_api, msg_held, order_book_rows, orders, portal_config

eBay: `/developer/key_management/v1/signing_key`, `/post-order/v2/cancellation/`, `/post-order/v2/return/`, `/sell/fulfillment/v1/order/`, `/ws/api.dll`, `Trading AddMemberMessageAAQToPartner`, `Trading AddMemberMessageRTQ`

### csLiveWatch
Slots (UTC): `*/2 * * * *` · engine/worker.js:33344

11 Dec (owner): eBay's own notices (sender eBay) are kept too, headers only, for the "eBay messages" box

Tables: accounts, buyer_messages, cs_sent_msgs, cs_shadow_cases, ebay_notices, items_api, portal_config

eBay: `/developer/analytics/v1_beta/rate_limit`, `/ws/api.dll`, `Trading GetMyMessages`

### csRefundBoxCron
Slots (UTC): `30 * * * *` · engine/worker.js:8516

the :30 slot. 16 Dec 2026 (owner: "pick everything up on a timely basis and show it on the portal"): the box is built EVERY hour now — a row approved in the afternoon is in the box within the hour instead of waiting for 23:30 (the Management note "N approved refunds waiting" still goes only in the 23:xx UK hour, BST and GMT alike). Then the reconciliation of BOTH sheets (csRefundRecon): every Midnight row placed, every RETURNS & REFUNDS refund matched. A build that fails is no longer silent: the reconciliation says so on the page, and at 23:xx Management is told.

Tables: alert_log, cases, cs_auto, cs_refund_box, cs_refund_recon_paid, cs_stepin, portal_config

eBay: `/post-order/v2/`, `/post-order/v2/cancellation/`, `/post-order/v2/return/`, `/sell/fulfillment/v1/order/`

### csRefundBoxTick
Slots (UTC): `*/2 * * * *` · engine/worker.js:8906

the two-minute cron: a row still waiting when nobody has the page open is finished here (one read when nothing waits)

Tables: audit, cases, cs_auto, cs_refund_box, portal_config

eBay: `/post-order/v2/cancellation/`, `/post-order/v2/return/`, `/sell/fulfillment/v1/order/`

### csStepInCron
Slots (UTC): `1 * * * *`, `3 * * * *` · engine/worker.js:9830

the :01 slot — 00:01 UK is the night run; 01:01–05:01 take what eBay opened later (or answered 5xx to); every hour takes in new requests, finishes half-done checks and reads the cases eBay is deciding

Tables: audit, cases, cs_stepin, cs_stepin_inbox, cs_stepin_runs, items_api, order_book_rows, order_processing, orders, portal_config, track_trace, tracking_inbox

eBay: `/post-order/v2/`, `/post-order/v2/casemanagement/`, `/post-order/v2/inquiry/`, `/sell/fulfillment/v1/order/`

### csSync
Slots (UTC): `0 * * * *` · engine/worker.js:6745

---------------- Phase D: the CS feeds — probed live 14 Aug, shapes are real ------------- Post-Order search endpoints answer the EXISTING tokens with 'IAF <token>' auth: cases (members[].caseId/caseStatusEnum/respondByDate), returns (members[].returnId/state/ creationInfo.reason/comments.content), inquiries = INR (members[].inquiryId/ inquiryStatusEnum). Analytics seller_standards_profile answers Bearer. Buyer messages ride Trading GetMyMessages headers. A NEW case/return/inquiry rings CS + management within the hour, with the respond-by date in the message — the date is the whole game in CS.

Tables: accounts, alert_log, buyer_messages, campaign_ads, campaigns, cases, items_api, late_marks, sync_state, users

eBay: `/post-order/v2/cancellation/`, `/post-order/v2/cancellation/search`, `/post-order/v2/casemanagement/`, `/post-order/v2/casemanagement/search`, `/post-order/v2/inquiry/`, `/post-order/v2/inquiry/search`, `/post-order/v2/return/`, `/post-order/v2/return/search`, `/ws/api.dll`, `Trading GetMyMessages`

### darkAccountWatch
Slots (UTC): `33 * * * *` · engine/worker.js:4329

say the size of it — "8 campaigns, all paused" is a different job from "never set up"

Tables: accounts, campaigns, items_api, sync_state, users

### feedbackSync
Slots (UTC): `50 * * * *` · engine/worker.js:9997

one read of the known keys + batched inserts — a first run carries 100 entries per account and per-row SELECT+INSERT pairs blew the invocation's subrequest budget

Tables: accounts, feedback, feedback_summary, sync_state, users

eBay: `/ws/api.dll`, `Trading GetFeedback`, `Trading GetUser`

### financeSync
Slots (UTC): `0 * * * *` · engine/worker.js:6611

10 pages = 1,000 transactions per account per run. Three pages was under one busy week's volume (Hafiza alone holds 8,404 lifetime), and a silent cap reads as "covered".

Tables: accounts, engine_config, items_facts, orders, portal_config, sales_daily, sync_state

eBay: `/developer/key_management/v1/signing_key`, `/sell/finances/v1/transaction`

### goliveCentralFill
Slots (UTC): `*/15 * * * *` · engine/worker.js:1910

(no note in the source)

Tables: central_fill, golive, hunt_rows, provenance, sync_state

### hiScan
Slots (UTC): `13 * * * *` · engine/worker.js:35894

---------- hiScan: the market scanner (hourly slice) ----------

Tables: hi_candidates, hi_keywords, hi_meta, hi_scan_log, hi_sightings, portal_config

eBay: `/buy/browse/v1/`

### hiTrack
Slots (UTC): `13 * * * *` · engine/worker.js:35980

---------- hiTrack: sold-count re-reads → real velocity ----------

Tables: adtool_listing_day, adtool_listings, ha_jobs, hi_candidates, hi_keywords, hi_meta, hi_outcomes, hi_rules, hi_scan_log, hi_sellers, hi_snap, hi_tp, hunt_rows, item_links, items_api, orders, policy_violations, portal_config, provenance, supplier_items, supplier_links, sync_state

eBay: `/buy/browse/v1/`

### huntSourcingFill
Slots (UTC): `*/15 * * * *` · engine/worker.js:2022

---------------- Item policy violations — the email archive (owner, 25 Sept) ---------------- "Email Archive of items policy violation … based on all accounts data … take it from messages. Build data from zero, and show all the items there. And if a product hunter is selecting that kind of item with those keywords again then give a warning to the hunter." eBay's own notices ("We hid some of your listings: Counterfeit policy", "Your listing has been removed", MC011 …) arrive in the SAME inbox csSync already mirrors into buyer_messages (sender 'eBay', headers only). This job (1) pages DEEPER into GetMyMessages history than csSync's newest-100 window — one page of 200 per account per run until eBay's history is exhausted, which is the "build data from zero"; (2) picks the violation notices out of buyer_messages by subject; (3) fetches their BODIES ten at a time (ReturnMessages) and reads …

Tables: sourcing, sync_state

### itemStats
Slots (UTC): `10 2 * * *` · engine/worker.js:32786

Split out of rollups so one heavy pass can never kill the books again.

Tables: ad_report_tasks, alert_log, automsg_queue, items_api, orders, sessions

### ladderWatch
Slots (UTC): `*/15 * * * *` · engine/worker.js:10235

Seed: every go-live (provenance row) from the last 3 days becomes a ladder row once.

Tables: alert_log, err_log, item_links, items_api, listing_ladder, order_processing, orders, portal_config, provenance, tasks, users

### lateDeliveryWatch
Slots (UTC): `0 * * * *` · engine/worker.js:4179

30 Aug (owner): "order rechecking should be very precise ... if 10 days passed and the order is still not delivered, show an alert." eBay's own promised window (est_delivery) is the yardstick: an order 10+ days old whose promise expired 2+ days ago and was never cancelled is a buyer staring at an empty letterbox. One summary letter per account per day.

Tables: orders, sync_state, users

### listerTopUp
Slots (UTC): `0 * * * *` · engine/worker.js:4627

23 Nov (owner): "every day at UK midnight look at how many listings each of the four listers has; whoever has fewer than 12, send them listings from the Send to lister box up to a total of 12, never more than 12 in a day." The hourly slot offers a turn every hour; this takes it only when the UK clock reads midnight (00:00 GMT in winter, which is 23:00 UTC in summer — the clock, not the slot, decides), and only once per UK day, so a late or doubled tick cannot deal twice. The day marker is written BEFORE the call, so a crash can never loop the dealing. The dealing itself is the Apps Script job of the same name, through the deployed /exec; one call does what it can inside its own time budget and says `more` while listers are still short and cards remain, so up to four calls ride one night. The result lands in sync_state for the morning read.

Tables: sync_state

### listingSync
Slots (UTC): `40 * * * *` · engine/worker.js:1649

Batched: 200 single .run()s per page were 200 separate subrequests inside a shared slot.

Tables: accounts, adtool_listings, adtool_number_register, items_api, portal_config, sync_state

eBay: `/ws/api.dll`, `Trading GetItem`, `Trading GetMyeBaySelling`

### markEndedListings
Slots (UTC): `*/15 * * * *` · engine/worker.js:1734

Ended listings never left: listingSync upserts what eBay returns and nothing ever marked the rows that stopped returning. The sync's page cursor makes a same-run diff unreliable, but api_synced_at is a clean proxy — every live listing is re-touched within a couple of hours at the 15-minute cadence, so an ACTIVE row untouched for a day is an ended item. Marked, not deleted: its history still joins orders and ads.

Tables: items_api

### marketingSync
Slots (UTC): `50 * * * *` · engine/worker.js:6966

Review 4: MARKETING — every sale event on every account, from eBay's own Promotions API. Stores each promotion with dates, status, discount and member listings; letters management 2 days before a running event ends ("arrange a new one"), and a daily digest of items that became ELIGIBLE to join a sale (14 days since their last observed revision) but sit in none.

Tables: accounts, adtool_number_register, adtool_orders, adtool_price_day, adtool_sale_membership_day, adtool_sale_tasks, adtool_sale_timeline, alert_log, items_api, portal_config, promo_members, promotions, sync_state

eBay: `/sell/marketing/v1/`, `/sell/marketing/v1/promotion`

### nightlyCatchup
Slots (UTC): `32 * * * *` · engine/worker.js:3945

THE NIGHTLY IS ALLOWED TO MISS — ONCE. Cloudflare skipped the 02:00 tick on 20 Aug and six jobs silently didn't run: the books stayed unfinalized, no daily ad reports were kicked, the validation never rang. This sentinel rides the half-past slot: any nightly job whose last clean run is older than 26 hours gets re-run, at most two per tick (oldest first), so a missed night self-repairs within three hours and never blows one invocation's budget.

Tables: accounts, ad_report_tasks, ads_daily, adtool_fixture, alert_log, automsg_queue, campaigns, cs_metrics, cs_standards, daily_health, items_api, items_facts, orders, portal_config, sales_daily, sessions, sync_state, users

eBay: `/sell/analytics/v1/customer_service_metric/`, `/sell/analytics/v1/seller_standards_profile`, `/sell/marketing/v1/ad_report_metadata/listing_performance_report`, `/sell/marketing/v1/ad_report_task`

### noSupplierScan
Slots (UTC): `32 * * * *` · engine/worker.js:2437

============================ TRACKING TRACE (owner, 2 Dec 2026) ============================ "Build a Tracking page: the day's orders, how many left China, arrived in the UK, are with the national courier, the local courier, out for delivery, delivered, refused — every detail in boxes. Check every tracking three times a day and keep the system updated: where each order is, which is lost, which has an issue, with its description." The source is the global tracking the team reads by hand today (global.cainiao.com). One call answers up to forty numbers with the full event list, and its event wording is the wording of the team's own ORDER CHECK SHEET ("Received by local delivery company", "Departed from customs", "Delivery attempt unsuccessful"). Every tracking number the engine knows — eBay's fulfilments in `trackings`, else the order's own column — is enrolled, read, and re-read every …

Tables: alert_log, items_api, items_facts, orders, sourcing, users

### offersAutoTick
Slots (UTC): `4-59/10 * * * *` · engine/worker.js:38554

THE JOB. Its own ten-minute invocation (see cronMap): it writes to eBay, so by this file's law it shares a budget with nothing. A tick with nothing eligible anywhere costs eight GETs and eight sync_state rows and writes no job row at all; the adtool_jobs row is opened only when there is something to send.

Tables: accounts, adtool_jobs, offers_auto_log, portal_config, sync_state

eBay: `/sell/negotiation/v1/find_eligible_items`, `/sell/negotiation/v1/send_offer_to_interested_buyers`

### openSync
Slots (UTC): `*/5 * * * *` · engine/worker.js:34020

WO-07 source of record: eBay's own open-order set, pulled complete per account and stamped. The dispatch metrics count ONLY rows carrying the account's latest complete stamp — a stale D1 row that eBay no longer lists as open simply is not in the universe (it shipped or closed long ago; history rows keep serving SHIPPED_7D/CANCELLED_30D). Run-success guard: a partial pull changes nothing (§3.3).

Tables: accounts, alert_log, orders, portal_config, sync_state

eBay: `/sell/fulfillment/v1/order`

### orderCostsFast
Slots (UTC): `0-58/2 * * * *` · engine/worker.js:7162

a late purchase must land on the day it is made: one older tab a run, in turn, of those that still hold an unbought order

Tables: order_book_rows, order_placed, orders, portal_config, sync_state

### orderSync
Slots (UTC): `*/5 * * * *` · engine/worker.js:4690

SHIP-BY is eBay's own deadline for this order, per line item. The portal used to invent it as "order date + 5 days" for every order alike, which is simply not what eBay promised the buyer: the handling time is set per listing, so a 1-day-handling item was being called on time four days after it was already late. Earliest line wins — the order is late as soon as any part of it is.

Tables: accounts, orders, portal_config, sync_state

eBay: `/sell/fulfillment/v1/order`

### policyScan
Slots (UTC): `50 * * * *` · engine/worker.js:2280

one-shot (25 Sept): three Apps Script runs ride the first tick after this deploy — the hunting-column migration, the 4-hourly report cadence (CONFIG rows), and a user push so the engine's checkpoint mirror follows at once. The editor's Run picker refused every automated click that night; engineRunJob is the same functions through the deployed /exec, key-gated. Flag set BEFORE running so a crash can never loop it; the result lands in the flag's value.

Tables: accounts, buyer_messages, items_api, policy_violations, portal_config, provenance, sync_state

eBay: `/ws/api.dll`, `Trading GetMyMessages`

### processWatch
Slots (UTC): `30 * * * *` · engine/worker.js:3831

R5 (Hasib): "if not processed after 1 business day show alert". Processed = an AliExpress order number or link on the order (the hourly sheet sweep + the portal's own add box are the two feeds). Letters ride the tier ladder so a growing pile re-rings the same day; the same hourly pass sends the 09:00 UK sourcing digest — ACTIVE items with no supplier link anywhere, by 30-day sales, which is the Order Processors' standing task queue.

Tables: alert_log, items_api, items_facts, orders, sourcing, sync_state, trackings, users

### reportsRelayToSheet
Slots (UTC): `*/15 * * * *` · engine/worker.js:4665

Owner (5 Sept): reports now SUBMIT on the engine (submitReportEngine) so staff get an instant, reliable save. This carries those engine-written rows to the REPORTS_2H sheet — the human record — so the sheet stays whole. It is the reverse of reportsSweep_ (which is sheet→D1). Engine rows are marked by a deterministic 'R2H:' id and an empty synced_at; the AS job dedups by email|date|checkpoint, so re-pushing an already-written row is harmless. Once the sheet has the row, reportsSweep_ carries it back and stamps synced_at, and it stops being picked up here. One cheap fetch, so it rides the 15-minute slot next to the sheet sweep.

Tables: reports_2h

### returnsSheetFeed
Slots (UTC): `0 * * * *` · engine/worker.js:9849

the tabs' own dropdown words, read once a run

Tables: accounts, cases, items_api, order_book_rows, order_processing, orders, portal_config, returns_sheet_log, tracking_inbox

eBay: `/sell/fulfillment/v1/order/`

### rollups
Slots (UTC): `10 2 * * *` · engine/worker.js:32625

BOUNDED (19 Aug): the 8-day rebuild plus a full sold_30d pass plus computeHealth in ONE invocation started dying silently once orders passed 16k rows — the Worker was killed mid-run, so the books simply stopped updating and every money screen went stale with no error anywhere. Each piece now runs in its own job with its own lease, and the day rebuild covers 3 days (yesterday can still be corrected) instead of 8.

Tables: accounts, ads_daily, campaigns, daily_health, items_api, items_facts, orders, sales_daily

### securitySweep
Slots (UTC): `10 2 * * *` · engine/worker.js:10063

Review 5 (Hasib, night order): "make a plan to do the cybersecurity of this portal every day." This sweep runs NIGHTLY and letters management on every finding. What it checks: sessions (purge expired, malformed tokens, per-user floods), the SUPER-USER ALLOWLIST (a new admin appearing is the loudest bell this portal can ring), role/status CHANGES since yesterday's snapshot (insider-threat guard), secrets presence, the CORS origin allowlist, and the day's failed-auth counter (probing detection). Human-side duties live in SECURITY.md.

Tables: alert_log, security_events, sessions, sync_state, users, users_snapshot

### selfTestJob
Slots (UTC): `10 2 * * *` · engine/worker.js:4133

Nightly: every failed check becomes a letter to Management — the validation is standing, not a one-off. Ref carries the day so a persistent failure rings daily until fixed, once a day.

Tables: ads_daily, ads_today, items_api, orders, sales_daily, sync_state

### signalReeval
Slots (UTC): `*/15 * * * *` · engine/worker.js:4208

TRUTH v2 WO-13: signals self-close. Every 30 minutes the conditions are re-evaluated; an open alert whose condition no longer holds is resolved with the reason on the row. Types covered: duplicate-campaign alerts (dup_state), price alerts (price_watch acked upstream), wasting alerts (ads_today), zero-sale decisions (listing_decisions PENDING).

Tables: alert_log, dup_state, portal_config

### signalsPull
Slots (UTC): `5-59/15 * * * *` · engine/worker.js:4609

Owner (5 Sept): signals were freezing — computeSignals (a heavy per-account sheet read) only ran on a gated MANUAL refresh, never on a schedule, so "went negative / worst CPC / returns" signals stopped appearing. The engine now triggers it hourly server-to-server. computeSignals keeps its own time budget on the Apps Script side, so a slow run simply continues on the next hour.

### sleepWatch
Slots (UTC): `*/15 * * * *` · engine/worker.js:3899

R5 (Hasib): "if one account does not give an order on ebay in the peak hours of 10am to 11pm UK — send an alert to management that the account is SLEEPING, look into it. No order for more than one hour in these timings = a message." Effective silence starts at the LATER of the last order and 10:00 UK, so the overnight quiet never counts. Tiers 1h/2h/4h/8h re-ring a still-sleeping account without 13 letters a day. When nearly every account is silent at once the problem is the FEED, not five shops — one letter says so instead of five crying wolf about the wrong thing. Only accounts that sold within 7 days play.

Tables: alert_log, orders, users

### standardsSync
Slots (UTC): `0 * * * *`, `30 * * * *`, `10 2 * * *` · engine/worker.js:10142

Seller standards move slowly — eBay evaluates monthly — so one nightly read per account is the honest cadence, and it keeps the hourly slot far from the subrequest cap.

Tables: accounts, cs_metrics, cs_standards, sync_state, users

eBay: `/sell/analytics/v1/customer_service_metric/`, `/sell/analytics/v1/seller_standards_profile`

### statusRefresh
Slots (UTC): `*/15 * * * *` · engine/worker.js:4518

Review 3, late-tracking ledger: an order that crosses 2 BUSINESS days with no dispatch is marked PERMANENTLY (INSERT OR IGNORE — the mark survives even after the order finally ships), so the Item risk board can count how often each listing does this. History cannot be reconstructed backwards (only current status is stored), so counting starts 21 Aug.

Tables: accounts, late_marks, orders, portal_config, sync_state, trackings

eBay: `/sell/fulfillment/v1/order/`

### stockWatch
Slots (UTC): `0 * * * *` · engine/worker.js:4294

8 Oct (Night Watch): this watch rides the HOURLY slot and its ref is day-stamped, so an item that stays at zero stock re-rang every single hour — 22 copies of the SAME (recipient, ref) bell on 7 Oct, per item, and 6,814 bells in the day across 2,860 real events. That is how the tray stopped being readable: Husnain was carrying 31,332 unread, Zain 29,788. queueNotify's LETTER half already refuses a second row for the same (recipient, ref) — "Same (recipient, ref) never files twice" — but the BELL half goes through notifInsert, whose INSERT OR IGNORE is keyed on as_id, and every engine-raised bell passes as_id ''. So the letter filed once while the bell rang all day; alert_log is therefore the honest record of what has already gone out. Ask it, and skip the items it has already covered today. Deliberately per ITEM, not per job-run (darkAccountWatch's whole-job cursor would have been wrong …

Tables: alert_log, items_api, users

### supplierLinkFill
Slots (UTC): `32 * * * *` · engine/worker.js:1801

(no note in the source)

Tables: golive, hunt_rows, item_links, items_facts, orders, provenance, sourcing, sync_state

### supplierLinkWatch
Slots (UTC): `*/15 * * * *` · engine/worker.js:3436

the standing watch (every 15 minutes): re-collect the selling set every 6 hours; read the links that are due — never-read first, then links of listings in trouble every 2 hours, then everything else once a day

Tables: golive, hunt_rows, item_links, items_api, items_facts, orders, provenance, sourcing, supplier_events, supplier_items, supplier_links, sync_state, users

### trackingBackfill
Slots (UTC): `*/15 * * * *` · engine/worker.js:3787

R7-3 (Hasib): "update trackings of all previous orders … you can take it from api too." eBay's own shipping fulfillments are the record of every tracking ever uploaded — from the portal, from the sheet flow, from anywhere. This walks FULFILLED orders that have no trackings row yet, newest first, 18 per run (each is one API call), until the history is drained; the '30' slot keeps it topped up forever after.

Tables: accounts, orders, sync_state, trackings

eBay: `/sell/fulfillment/v1/order/`

### trackingInboxRetry
Slots (UTC): `*/15 * * * *` · engine/worker.js:34002

Quarter-hour job: expire, retry NO_MATCH rows (aliSweep fills numbers hourly), push matches when live. Cheap D1 work in shadow; in live mode each push is two eBay calls plus the bridge.

Tables: accounts, alert_log, orders, portal_config, sync_state, tracking_inbox, trackings

eBay: `/sell/fulfillment/v1/order/`, `/ws/api.dll`, `Trading GeteBayDetails`

### trackingTrace
Slots (UTC): `4-59/5 * * * *`, `5-59/15 * * * *` · engine/worker.js:2919

the job: enrol, pick what is due, read it from the global tracking in batches, write what changed

Tables: order_book_rows, portal_config, sync_state, track_trace, track_trace_runs, trackings

### trafficNow
Slots (UTC): `4-59/5 * * * *` · engine/worker.js:31405

SKIP BEFORE CALL. Every reason to stay away from eBay is settled here, from stored state alone, before a token is minted or a byte is sent.

Tables: accounts, portal_config, sync_state, traffic_clock_baseline, traffic_daily, traffic_hour, traffic_quota

eBay: `/sell/analytics/v1/traffic_report`

### trafficQuota
Slots (UTC): `20 * * * *` · engine/worker.js:31541

---- READ THE QUOTA, DO NOT GUESS IT (2 Nov 2026) ------------------------------------------- eBay publishes what it will allow on an endpoint of its own, per API and per resource, with how many calls are left and when the window resets. One GET per account per hour, and nothing of that endpoint is used for anything else. Everything the sampler decides is worked out from what this stores, so the cadence is eBay's own arithmetic and not a figure somebody typed into this file. It is a READ: it changes nothing at eBay and it cannot.

Tables: accounts, portal_config, sync_state, traffic_quota

### trafficSync
Slots (UTC): `40 * * * *` · engine/worker.js:30820

---------------- TRAFFIC (Hasib item 11): eBay's own Traffic Report, proven in the probe. Per-day account series + per-listing drilldown for 7 and 30 days. eBay refreshes this data on its own slow clock — hourly here is already ahead of it.

Tables: accounts, sync_state, traffic_listing

eBay: `/sell/analytics/v1/traffic_report`

### truthAlertSweep
Slots (UTC): `10 2 * * *` · engine/worker.js:4252

TRUTH v2 WO-13 (one-time, re-runnable): the old-generation alert backlog, re-evaluated under the new definitions. Event letters (campaign items moved, CPC research, price-rise letters) describe a moment; under the register the LIVE pages carry the current truth, so an unacked event letter past its horizon closes with the reason on the row. Nothing is deleted; clearing resolved_at brings any letter back. The real queues (price_watch, listing_decisions, keyword_tasks, dup_state) are untouched — they are the truth, letters only mirror it.

Tables: alert_log, portal_config, sync_state

### truthTier1
Slots (UTC): `*/15 * * * *` · engine/worker.js:35098

dispatch invariant + D1 recompute per account

Tables: accounts, alert_log, campaign_ads, campaigns, cases, items_api, keyword_tasks, orders, portal_config, recovery_cases, sheet_rows, sync_state, tasks, tracking_inbox, trackings, users, validation_runs

### truthTier3Gate
Slots (UTC): `0 * * * *` · engine/worker.js:35300

One day, every account, re-read from the money-book mirror. Lifted out of truthTier3 so the backfill below can re-check a day the rolling window has already passed: tier3 only ever looks at days -2..-7, so a metric that started being emitted today is never filled in for the days before it — which is exactly how 4-11 Sept ended up with verified profit and unverified VAT.

Tables: accounts, alert_log, orders, sheet_rows, sync_state, validation_runs

### ttBoardWarm
Slots (UTC): `*/5 * * * *` · engine/worker.js:3108

13 Dec: every 5 minutes the board the page opens on (last 14 days, every account) is rebuilt, so nobody meets a cold one

Tables: items_api, order_book_rows, orders, portal_config, track_trace, track_trace_runs, trackings

### ttListingWarm
Slots (UTC): `*/2 * * * *` · engine/worker.js:3122

17 Dec: the fastest-listings read (60 days, every account) kept warm on the light 2-minute slot — NOT the 5-minute one, where a dozen jobs share one invocation's subrequest budget and the title lookups failed silently (a title-less board was kept for a day). Builds at most every ~10 minutes; one KV read otherwise.

Tables: listing_speed_snap

### uncampaignedDigest
Slots (UTC): `33 * * * *` · engine/worker.js:4145

Item 9's bell: the advertising person hears ONCE a day how many active listings sit in no campaign — a digest, not a flood; the list itself lives on the Campaign watch screen.

Tables: campaign_ads, items_api, sync_state, users

### violationsSync
Slots (UTC): `*/15 * * * *` · engine/worker.js:10676

---------------- ads spend (real CPQ) — eBay's report API is asynchronous ---------------- Nightly: ask each account for yesterday's listing-level performance report, choosing metric keys from eBay's own metadata so a CPS account (ad_fees) and a CPC one (cost) both work. Hourly: poll the tasks, download finished reports (gzip handled, zip refused honestly), and land the numbers in ads_daily (CPQ = spend ÷ units sold) + sales_daily.ads. Every eBay refusal is recorded verbatim in ad_report_tasks.error / sync_state — this is the one flow built against a spec we cannot probe synchronously, so the errors ARE the iteration loop.

Tables: accounts, sync_state, users, violations

eBay: `/sell/compliance/v1/listing_violation`, `/sell/compliance/v1/listing_violation_summary`


# Part D — The engine’s 412 actions

Every call is `POST {action, payload, idToken|session|key}`. Who may call: **any** = an approved, signed-in person (many then check the role inside) · **mgmt** = Management or Ops Head · **sync** = the sync key · **splkey / cskey / tracking / sheet** = that one helper’s own key · **public** = nobody checked.

### accountDay
Who: **mgmt** · line 51548 · takes `account`, `date`

Review 3: "custom date account KPIs are showing wrong and not connected" — the day view now has ENGINE truth for any (account, date): the books row, traffic, and the live order count, straight from the same tables every money screen reads.

Tables: orders, sales_daily, traffic_daily

### accountDropUnconnected
Who: **sync** · line 52107 · takes `account`

29 Oct (owner): a row was created under a misspelt name ("Rabia Masoof") before the account ever consented. Drops an accounts row ONLY while it holds no token and is switched off — a connected account can never be removed this way. Audited.

Tables: accounts, audit

### accountHealth
Who: **any** (roles named in it: Management, Ops Head) · line 51713

Account health (own menu, §9-C): live numbers plus the nightly trend. Management-only — revenue and loss counts are account totals.

Tables: accounts, campaigns, cs_metrics, cs_standards, daily_health, items_api, items_facts, orders, sync_state

### accountKpisEngine
Who: **mgmt** · line 39629

Account KPIs from the ENGINE for every account (night review: two accounts said "not computed yet" for ever because the sheet cache's round-robin never reached them, and a third was sparse). 30-day window; traffic from eBay's own report; ads from both families plus today's intraday. Same money gate as the KPI screen.

Tables: ads_daily, ads_today, items_api, orders, traffic_daily

### accountListEngine
Who: **any** · line 45734

3 Sept — the two dropdowns loaded on almost every page (account picker, assign-to picker) were the last high-traffic Apps Script READS; at PKT peak they took 30+ seconds and hung every page that opened one. Served from D1 now (accounts + users are already mirrored).

Tables: accounts

### accountReport2
Who: **mgmt** · line 47199 · takes `account`

30 Aug (owner): "Account report ... use the brain of the account report sheet and develop your own brain" - the ENGINE REPORT tab's own shape, served live: a 30-day summary, the day rows, and the account's top items, straight from the engine. No workbook required.

Tables: items_api, orders, sales_daily

### ackViolation
Who: **any** (roles named in it: CS, Management, Ops Head) · line 43777 · takes `id`

Violations carry an accountability field — §11.3's spirit: someone must SEE it.

Tables: violations

### activeListings
Who: **any** · line 40763 · takes `account`, `q`

Active Listings dashboard read (§5 second-module 2/3): API truth + sheet facts joined at the edge, stripped per §6 before it leaves. Sir Hasib rows arrive via the sheets bridge into items_facts with source='SHEET' (G-2 chip).

Tables: ads_daily, ads_today, adtool_intraday_latest, adtool_listing_day, campaign_ads, campaigns, golive, hunt_rows, items_api, items_facts, orders, provenance, sourcing, sync_state

### activeSplit
Who: **any** · line 44423

R8-3d: ACTIVE listings split — CPC-family vs General/Dynamic, by REAL campaign membership.

Tables: campaign_ads, campaigns, items_api

### adsAdProbe
Who: **sync** · line 46749 · takes `account`, `campaign_id`, `listing_id`

NOT named adtool*: the router role-gates every action whose name starts with adtool (`if (action.indexOf('adtool') === 0 && !adtRoleAllowed(ctx2.user))`), because the advertising KV cache is keyed by profit class rather than by role. A sync-key call carries no user, so an adtool-named route is unreachable with the key however its own `auth` reads. This one answered 'auth' to a valid key until it was renamed. It returns no profit figure, so it does not want the adtool auto-strip either.

Tables: accounts, campaigns

eBay: `/sell/marketing/v1/ad_campaign/`

### adsAuditProbe
Who: **sync** · line 48893 · takes `check`, `day`, `days`, `from`, `item_id`, `key`, `limit`, `offset`, `to`

THE NUMBER AUDIT'S OWN READER (5 Nov, the owner: "the whole system is stuck, check all the portal's numbers properly again"). The portal's derived tables are role-gated on every page, so from outside a session there was no way to set a day row beside the eBay report row it is made of — which is how a roll-up that stopped on 2 November went four days without anybody being able to prove it from a key. READ-ONLY and sync-key gated, EXACTLY as backupDump is: auth 'sync', the SYNC_KEY and nothing else. It writes nothing, creates no schema, decides nothing and reaches no eBay endpoint. Deliberately NOT named adtool*, because the router role-gates that prefix before it has a user to judge and a key

Tables: ads_daily, ads_today, adtool_ads_daily, adtool_ads_daily_vintage, adtool_decisions, adtool_descriptors, adtool_forecast, adtool_intraday_latest, adtool_jobs, adtool_listing_day, adtool_listing_hour, adtool_listing_slot, adtool_listing_today, adtool_listings, adtool_number_register, adtool_orders, adtool_price_day, adtool_profiles, adtool_reports, adtool_roas, adtool_sale_membership_day, adtool_scope_day, adtool_stages, items_api, portal_config, traffic_daily, traffic_hour, traffic_listing

### adsBoard
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head, Team Lead) · line 39143 · takes `account`, `days`, `from`, `period`, `to`

Account-level ad-spend totals are a money read: the gate mirrors the screen's own role list exactly (CAMPAIGN_ROLES also carries CS, which must not see totals).

Tables: ads_daily, ads_today, adtool_ads_intraday, adtool_intraday_latest, adtool_listing_day, adtool_peak_stops, adtool_ppc_events, campaign_ads, campaigns, items_api, sales_daily, sync_state

### adsBoostCampaigns
Who: **sync** · line 47816 · takes `add`, `by`, `remove`

24 Dec (owner): the all-listings BOOST campaigns — a dummy campaign per account that runs 100+ listings for the account's boost. Registered here (portal_config adtool_boost_campaign_<id> = on), every membership rule ignores them: not a duplicate, not "on CPC" on the live-listings pages, not an active PPC listing, not switched, not paused by the rules; a listing whose only CPC ad is a boost ad is a gap and goes to General Dynamic / General. list | add [{campaign_id, account, name}] | remove [ids]

Tables: audit, campaign_ads, campaigns, portal_config

### adsEarnSeries
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head, Team Lead) · line 39090 · takes `account`, `days`, `from`, `to`

27 Nov (owner): the ads-against-earning chart on the Advertising overview and the Ads command centre — per UK day: ad spend incl VAT (red), the ORDER EARNING of the sales eBay credits to the ads (green) and the difference (blue). eBay credits revenue to an ad, never an earning, so the earning is that revenue through the day's own order-earning ratio from the order ledger (fee-landed orders: sold minus eBay fees, over sold), per account where one is asked for; the window's ratio stands in for a day without a landed fee. Published days come from eBay's daily table; today is the live readings, as on the command centre.

Tables: ads_daily, ads_today, adtool_ads_intraday, adtool_intraday_latest, orders

### adsFreshnessProbe
Who: **sync** · line 48786

FR, the two thresholds, named as every other answer on this tool names them and read through the one helper: a probe that judged a gap by its own pair would be the second opinion this route exists to rule out.

Tables: accounts, ad_report_tasks, ads_today, adtool_ads_intraday, adtool_alerts, adtool_apply_log, adtool_cpc_blacklist, adtool_intraday_latest, adtool_intraday_ticks, adtool_listing_today, adtool_number_register, adtool_orders, adtool_peak_items, adtool_peak_rerun, adtool_peak_rerun_sent, adtool_peak_stops, alert_log, audit, items_api, orders, portal_config, sync_state, users

eBay: `/sell/marketing/v1/ad_report/`, `/sell/marketing/v1/ad_report_task`, `/sell/marketing/v1/ad_report_task/`

### adsJobHealthProbe
Who: **sync** · line 48717

THE FRESHNESS EVIDENCE, BY KEY (owner's brief, 31 Oct, §6.7). Everything this tool says about today stands on the five-minute reading, and until now the only way to see whether that reading is landing was to open the Data health page in a browser with a portal session. This route is the same evidence off the same function, so a night check or a manager with the key can settle "are today's figures real" without one. AUTHENTICATED EXACTLY AS backupDump IS: auth 'sync', so the SYNC_KEY and nothing else. NOT named with the adtool prefix on purpose — the dispatcher refuses an action whose name begins with it unless the CALLER holds an advertising role, and a key route has no caller to hold one. I

Tables: sync_state

### adsJobsProbe
Who: **sync** · line 48772 · takes `job`, `limit`

READ-ONLY, sync key: the engine's own job trail (adtool_jobs) for one job, newest first, with the database clock beside it, so a job that starts and never finishes can be seen without a session (31 Oct: adtoolRollups had not completed since 07:27 and nothing readable said why).

Tables: adtool_jobs, sync_state

### adsKwLadder
Who: **sync** · line 47830 · takes `account`, `apply`, `campaigns_only`, `force`, `full`, `keywords_only`, `kick`, `only_campaigns`, `poll`, `run`

23 Dec (owner, Rule 18): the keyword ladder by hand — kick the reports, poll them, read the plan (dry), run the job, or send one account's plan

Tables: accounts, ad_report_tasks, adtool_ads_daily, adtool_apply_log, adtool_jobs, adtool_kw_steps, adtool_kw_week, adtool_ppc_events, adtool_ppc_items, adtool_ppc_protect, audit, campaign_ads, campaigns, portal_config, sync_state

### adsListingProbe
Who: **sync** · line 48349 · takes `item_id`, `pattern`

the probe forwards the reader's window and nothing else, so the pattern blocks can be checked by key

Tables: adtool_actions, adtool_ads_daily, adtool_campaign_ad_events, adtool_campaign_archive, adtool_decisions, adtool_descriptors, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_hour, adtool_listing_month, adtool_listing_today, adtool_listing_week, adtool_listings, adtool_narratives, adtool_number_register, adtool_peak_items, adtool_peak_schedule, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_revisions, adtool_profiles, adtool_regimes, adtool_sale_membership_day, adtool_sale_timeline, adtool_stages, campaign_ads, campaigns, items_api, portal_config, sync_state

### adsListingRevisions
Who: **sync** · line 47905

Tables: adtool_lr_items, adtool_lr_lists, adtool_orders, adtool_ppc_items, adtool_ppc_protect, adtool_ppc_revisions, items_api

### adsListingRevisionsPush
Who: **sync** · line 47902

24 Dec (owner: "whatever revisions you do, all of it is on record"): the revision agent's own track record. The agent writes the lists it was given and what became of every listing on them; the Listing revisions page reads it. Nothing here touches eBay, an ad or a rule. Named ads*, never adtool*.

Tables: adtool_lr_items, adtool_lr_lists, audit

### adsNegativeAck
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head, Team Lead) · line 39068 · takes `account`, `day`, `item_id`, `note`

the acknowledgement of a provisional went-negative row: who, when, and the comment the Signals page has always required; one per day and listing, the latest word winning

Tables: adtool_neg_ack

### adsNegativeDay
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head, Team Lead) · line 38897 · takes `account`, `day`, `days`

21 Nov (owner: "went negative only shows up to the 19th, not yesterday the 20th — why, fix it"). The WENT NEGATIVE cards are raised by the Signals scan from each account's Sales Analysis day tab, and that tab is built only once the day can be costed, usually well into the next day; until it exists the scan answers "not connected yet" and no card can be raised. This read answers the command centre from the engine's OWN day ledger instead — the per-listing actual profit the Product history's By period table shows — so yesterday's negatives are on the board from the morning, marked provisional; the cards, with their Acknowledge, follow when the tab lands.

Tables: adtool_actions, adtool_campaign_ad_events, adtool_listing_day, adtool_neg_ack, items_api

### adsOrphanSweep
Who: **sync** · line 48343 · takes `account`, `cap`, `dry_run`, `ms`

THE ONE-OFF SWEEP, run by key and never by cron (owner, 16 Nov 2026). It asks eBay once about every campaign that has ad rows and no campaign row, and does what the answer says: a 404 writes the history and removes the rows, a 200 puts the campaign back and leaves the ads alone. Pass dry_run to see the counts without writing anything.

Tables: accounts, adtool_campaign_ad_events, adtool_campaign_archive, adtool_number_register, campaign_ads, campaign_events, campaigns, portal_config, sync_state

eBay: `/sell/marketing/v1/ad_campaign/`

### adsPauseListing
Who: **any** · line 46689 · takes `account`, `campaign_id`, `listing_id`

WO-08 ✕ action: pause ONE CPC ad by listing id. User-triggered only — never called by any cron/sync path (R10). COST_PER_SALE campaigns have no pause-per-ad on eBay; refused here.

Tables: accounts, campaign_ads, campaign_events, campaigns, portal_config

eBay: `/sell/marketing/v1/ad_campaign/`

### adsPeakHoldSet
Who: **sync** · line 47998 · takes `by`, `rows`

11 Dec (owner): HOLDS, MANY AT ONCE, THROUGH THE SYNC KEY. The page's own route (adtoolPeakHold) is one listing per call behind an advertising role, and the owner's order that evening was two hundred and eighty-three of them. This is the same write — the hold column, the audit row, the page memo dropped — for a list of rows, gated exactly as backupDump is. It sends nothing: a hold is a wanted state, and the only thing that reaches eBay is the quarter-hourly switch, for an account whose live switch is on. Named ads*, never adtool*, because the dispatcher refuses that prefix to a caller without a role.

Tables: adtool_peak_items, audit, portal_config

### adsPeakOverviewProbe
Who: **sync** (roles named in it: Management) · line 48171 · takes `account`, `full`, `period`

THE PEAK-TIME OVERVIEW, READABLE WITH THE SYNC KEY ALONE (31 Oct, section 2 of the owner's brief). The section's whole claim is that it is the Overview's own figures over one cohort, so the claim has to be checkable from outside a signed-in browser: this answers with both cohort answers, the reconciliation the page prints, and the acceptance check itself, worked out for today, the last seven days and the last twenty eight. Authenticated exactly as backupDump is: auth 'sync', so the SYNC_KEY and nothing else. It is deliberately NOT named adtool*, because the router role-gates that prefix before it has a user to judge and a key-authed call has none. Every collective profit figure is stripped o

Tables: adtool_listing_day, adtool_listing_today, adtool_peak_items

### adsPeakPlanProbe
Who: **sync** · line 48388 · takes `day`, `days`, `item_id`

§3 of the 31 Oct brief, read-only and by key: the 24-hour pattern engine's own evidence. It exists so the acceptance checks can be PRINTED rather than asserted: §6.3 the hourly profile against eBay's own daily totals for a few listings over a few days, §6.4 the schedule explained hour by hour, §6.5 a hold or a schedule respected by the switch. Deliberately NOT adtool-prefixed, and gated like backupDump: it reaches no eBay endpoint, writes nothing and decides nothing.

Tables: adtool_apply_log, adtool_cpc_blacklist, adtool_jobs, adtool_listing_day, adtool_listing_hour, adtool_number_register, adtool_peak_items, adtool_peak_rerun, adtool_peak_schedule, adtool_peak_stops, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, adtool_regimes, audit, portal_config

### adsPeakRemoveSet
Who: **sync** · line 48028 · takes `by`, `rows`

12 Dec (owner): TAKE MANY LISTINGS OFF THE PEAK LIST THROUGH THE SYNC KEY — the same write as adtoolPeakRemove (the row STAYS, stamped with who took it off and when; the page memos dropped), for a list of rows. A row taken off this way is one "a person took off the list before", so the nightly new-listing rule leaves it alone. Sends nothing to eBay. Named ads*, never adtool*.

Tables: adtool_peak_items, audit

### adsPeakTrail
Who: **sync** · line 48050 · takes `account`, `added_at`, `added_by`, `auto`, `campaign_id`, `days`, `hours`, `item_id`, `removed_at`

every read behind one try, and a read that FAILS says so rather than answering with an empty list: on an evidence route the difference between "nothing happened" and "I could not look" is the whole point, and a missing table or a column a migration never took reads identical to a quiet day otherwise.

Tables: accounts, ad_report_tasks, ads_today, adtool_ads_intraday, adtool_apply_log, adtool_cpc_blacklist, adtool_intraday_latest, adtool_intraday_ticks, adtool_jobs, adtool_listing_today, adtool_number_register, adtool_orders, adtool_peak_items, adtool_peak_rerun, adtool_peak_rerun_sent, adtool_peak_schedule, adtool_peak_stops, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, alert_log, audit, campaign_ads, campaigns, items_api, orders, portal_config, sync_state, users

eBay: `/sell/marketing/v1/ad_report/`, `/sell/marketing/v1/ad_report_task`, `/sell/marketing/v1/ad_report_task/`

### adsPpcDayReport
Who: **sync** · line 47911 · takes `day`, `make`, `pdf`

Tables: adtool_ads_intraday, adtool_apply_log, adtool_intraday_latest, adtool_jobs, adtool_orders, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_reports, adtool_ppc_revisions, items_api, orders, portal_config

### adsPpcDryRun
Who: **sync** · line 47908

Tables: ads_daily, adtool_ads_daily, adtool_ads_intraday, adtool_apply_log, adtool_cpc_blacklist, adtool_intraday_latest, adtool_jobs, adtool_orders, adtool_peak_items, adtool_peak_stops, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, adtool_ppc_revisions, audit, campaign_ads, campaigns, items_api, orders, portal_config, sync_state

eBay: `/sell/marketing/v1/ad_campaign/`

### adsPpcProbe
Who: **sync** · line 47934 · takes `after`, `after_day`, `board`, `days`, `spend_probe`

a direct look at the as-of readers, for checking a replay against the raw rows (read only)

Tables: adtool_ads_intraday, adtool_apply_log, adtool_intraday_latest, adtool_jobs, adtool_orders, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, adtool_ppc_revisions, items_api, orders, portal_config, sync_state

### adsPpcProtect
Who: **sync** · line 47920 · takes `add`, `by`, `refresh`, `remove`

Tables: adtool_apply_log, adtool_orders, adtool_peak_items, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, audit, campaign_ads, items_api, portal_config

### adsRevisionBack
Who: **sync** · line 47853 · takes `by`, `campaign_id`, `item_id`, `note`, `plan`, `stage`, `start_day`

24 Dec (owner): the agent built the new listing's keyword campaign — it becomes an all-day row under the rules

Tables: adtool_peak_items, adtool_ppc_events, adtool_ppc_items, adtool_ppc_protect, adtool_ppc_revisions, audit

### adsRevisionProgress
Who: **sync** · line 47847 · takes `by`, `item_id`, `rows`

Tables: adtool_ppc_events, adtool_ppc_revisions

### adsRevisionQueue
Who: **sync** · line 47797 · takes `include_not_waiting`, `status`

20 Dec (owner, "PPC Automation — The Final Rules"): THE REVISION HAND-OVER AND THE DRY RUN, through the sync key. The portal cannot run Hasib's revision agent; it hands items over (a row here, the ad paused, a letter) and the agent hands them back through adsRevisionBack, which puts the item back on the air with a fresh £5 at its hours. adsPpcDryRun sends nothing and writes nothing: it is the owner's "show one day's dry run". Named ads*, never adtool*.

Tables: adtool_ppc_items, adtool_ppc_protect, adtool_ppc_revisions, items_api

### adsSaleProbe
Who: **sync** · line 48486 · takes `account`, `rows`

THE FRIDAY BATCH'S EVIDENCE ROUTE (the owner's request, 6 November 2026). Read-only and by key, gated like backupDump: it reaches no eBay endpoint, writes nothing of its own beyond the documented settings the page's own seed writes, and decides nothing. It exists so the owner can be shown REAL figures for the batch coming before he opens the page: the four settings in force, the batch calendar, the counts per account and per group, and the first ten rows of this batch with the money a unit makes now and the money it would make at the sale price. Deliberately NOT adtool-prefixed, so it sits with the other key-gated probes and is not wrapped by the collective-profit strip; there is no collecti

Tables: adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listings, adtool_number_register, adtool_price_day, adtool_sale_membership_day, adtool_sale_tasks, adtool_sale_timeline, items_api, portal_config, promotions, sync_state

### adsTrafficProbe
Who: **sync** · line 39444 · takes `account`, `date`

THE HOUR BLOCK, READABLE WITH THE SYNC KEY ALONE (owner, 2 Nov). The clock that fills these bars was created today and runs from a cron, so "the page shows nothing" and "nothing has been recorded yet" look identical from outside and only one of them is a fault. This answers that from the key: when the clock started, which dates it holds, the three series for the day asked about, the window's averages, and when trafficNow last ran and whether it last refused. Authenticated exactly as backupDump is — auth 'sync', the SYNC_KEY and nothing else — and deliberately NOT named adtool*, because the router role-gates that prefix before it has a user to judge and a key-authed call has none. IT NEVER WR

Tables: accounts, adtool_orders, portal_config, sync_state, traffic_clock_baseline, traffic_hour, traffic_quota

### adsTruth
Who: **any** · line 46791 · takes `account`

WO-08: the advertising truth for the three pages — split, multi-running with per-campaign chips exactly as eBay's Ads tab shows them, and the no-campaign list.

Tables: alert_log, campaign_ads, campaigns, items_api

### adsVideoProbe
Who: **sync** · line 48604 · takes `expect`, `fetch_thumb`, `item_id`

THE VIDEO EVIDENCE ROUTE (31 Oct, §4, acceptance). Read-only and key-gated, so the acceptance checks can be run without a portal session and without a browser. It sends nothing to eBay of its own: the only fetch it ever makes is the thumbnail read for ONE listing a caller names, and that is the same read the sweep makes, so the route can prove the date recipe rather than describe it. `expect` is how the 18 October study stays the test: hand it { item_id: 'YYYY-MM-DD' } and it says how many of the stored dates agree with it, which ones do not, and which it has not got yet. Nothing in that comparison is written.

Tables: accounts, adtool_jobs, adtool_listing_day, adtool_listing_video, adtool_listings, items_api, listing_ladder, portal_config, sync_state

eBay: `/commerce/media/v1_beta/video/`, `/ws/api.dll`, `Trading GetItem`

### adsWhereProbe
Who: **sync** · line 48291 · takes `item_id`

WHICH CAMPAIGNS ONE LISTING IS IN, ANSWERABLE FROM OUTSIDE THE PORTAL (owner, 16 Nov 2026). The duplication question caused wrong decisions because nobody could check it without opening a browser and reading two screens that disagreed. This answers it in one call: the rows exactly as Product history returns them, the one shared verdict over those rows, whether the Where page would show this listing in its Duplication section or in Gaps, and when eBay was last asked about the listing by hand. IT ASKS EBAY NOTHING. The eBay stamp is the one already on record for this listing's last re-read, so the probe can be run as often as anybody likes without spending the day's watch allowance. No money a

Tables: adtool_ads_daily, adtool_campaign_ad_events, adtool_campaign_archive, adtool_number_register, campaign_ads, campaigns, items_api, portal_config

### adtoolAccounts
Who: **any** · line 15041 · takes `account`

account and fleet rows carry no profit — the brief's rule; profit is item-level only (PROFIT_ITEM_ONLY)

Tables: accounts, ad_report_tasks, adtool_intraday_latest, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_today, adtool_listings, adtool_number_register, adtool_profiles, adtool_regimes, adtool_stages, portal_config, sync_state

### adtoolActionLog
Who: **any** · line 14125 · takes `item_id`, `note`, `pattern`, `type`

the page reloads itself straight after this, and the answer it reloads is now a memoised one: drop this listing's entry or the note somebody just logged is missing from the log they are looking at for up to two minutes. The page sends the pattern window it is showing, so the entry ITS OWN reload will read is dropped as well as the default one. A window that cannot be read is not a reason to refuse a note: the key falls back to the default.

Tables: adtool_actions, adtool_listings, portal_config

### adtoolAlerts
Who: **any** · line 16427 · takes `alert_id`, `enabled`, `op`, `rule_id`

Phase 4 (big update): every alert reads as what happened / where / why it matters / what to do / how urgent. The rule text is `what`, the rule's why_matters is `why_matters`, the suggested action is `do`, and urgency is 'overdue' for a high alert open over 24 h else severity-derived. Open rows measure hours from fired to now; history rows from fired to when they cleared or were acknowledged.

Tables: adtool_alert_rules, adtool_alerts, adtool_jobs, adtool_listings, adtool_number_register, audit, items_api, portal_config, validation_runs

### adtoolApplyPage
Who: **any** · line 17790 · takes `account`, `id`, `on`, `op`

undoing a PEAK switch has to stop the switching as well as put the ad back, or the next quarter-hour tick reads the ad as being in the wrong state for its hours and sends the very change somebody has just undone. So the listing's switching is turned off and the row says so: the hours stay on the list to be looked at, and somebody has to arm it again on the page before the system touches it. Without this an undo was a fifteen minute reprieve.

Tables: accounts, adtool_apply_log, adtool_number_register, adtool_peak_items, audit, items_api, portal_config, sync_state, users

### adtoolCampaignBoard
Who: **any** · line 21508 · takes `account`, `from`, `period`, `status`, `to`

THE GATE RUNS BEFORE THE CACHE, AND MUST STAY THAT WAY. A cache hit that skipped the role check has shipped in this codebase before: the cache key carries the caller's profit class, not the caller's role, so a stored answer can never be the thing that decides who may read the page. Refuse first, then look for a cached answer. The role half runs before the seed as well, so a caller who may not be here writes nothing at all; the seed has to come before the page-flag half, because the seed is what puts the flag there.

Tables: adtool_ads_daily, adtool_intraday_latest, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_today, adtool_number_register, campaign_ads, campaigns, portal_config, sync_state

### adtoolCampaignListings
Who: **any** · line 21525 · takes `account`, `campaign_id`, `from`, `period`, `to`

Tables: adtool_intraday_latest, adtool_listing_day, adtool_listing_today, adtool_number_register, campaign_ads, campaigns, items_api, portal_config, sync_state

### adtoolCampaigns
Who: **any** · line 14603

fix 6: a status is only as current as the last time eBay was asked, so each row carries the stamp. The stamp only: the page turns it into words, so a page left open keeps counting.

Tables: accounts, ads_daily, adtool_ads_daily, adtool_campaign_ad_events, adtool_campaign_archive, adtool_listings, adtool_number_register, alert_log, campaign_ads, campaign_events, campaigns, cpc_live_events, dup_state, items_api, keyword_tasks, portal_config, sync_state

eBay: `/sell/marketing/v1/ad_campaign`

### adtoolCases
Who: **any** · line 15077 · takes `account`, `set`

fleet, case-type and account × type rows carry spend / return only; profit is per item under the law

Tables: accounts, ad_report_tasks, adtool_intraday_latest, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_today, adtool_listings, adtool_number_register, adtool_overrides, audit, items_api, portal_config, sync_state

### adtoolCategories
Who: **any** · line 15061 · takes `account`

Tables: accounts, ad_report_tasks, adtool_intraday_latest, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_today, adtool_listings, adtool_number_register, adtool_orders, portal_config, sync_state

### adtoolChangeDay
Who: **any** · line 23004 · takes `account`, `day`, `direction`

THE GATE RUNS BEFORE THE CACHE, AND MUST STAY THAT WAY. The cache key carries the caller's profit class, not the caller's role, so a stored answer can never be the thing that decides who may read the page: refuse first, then look for a cached answer. The role half runs before the seed as well, so a caller who may not be here writes nothing at all, and the seed has to come before the page-flag half because the seed is what puts the flag there.

Tables: adtool_apply_log, adtool_campaign_ad_events, adtool_campaign_archive, adtool_decisions, adtool_listing_day, adtool_listings, adtool_number_register, campaign_ads, campaign_events, campaigns, items_api, portal_config, sync_state

### adtoolCommand
Who: **any** · line 16223 · takes `account`, `cohort`

28 Oct: THE PAGE THIS FLAG IS NAMED AFTER NO LONGER EXISTS, and the flag still gates this action. "Today at a glance" became blocks 2 to 5 of the Overview, which is the landing page, and "Listings spending today" is a page of its own off the same answer. So turning adtool_page_command off now empties most of the landing page and all of that one. The key is deliberately NOT renamed: a rename would read as unset and turn the action off for everyone. Leave it on.

Tables: accounts, ad_report_tasks, adtool_ads_intraday, adtool_alerts, adtool_decisions, adtool_intraday_latest, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_hour, adtool_listing_today, adtool_listing_video, adtool_number_register, adtool_peak_items, adtool_profiles, adtool_reports, items_api, orders, portal_config, sync_state

### adtoolCpcBlacklist
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head) · line 23134 · takes `item_id`, `note`, `on`

28 Nov (owner): "once a listing is assigned to that box, unless undone by a person, it is not allowed to play in any CPC or be selected by any future automation". On: the row is written, every live cost-per-click ad the listing has is paused now (through the peak sender, under the account's live switch), and from then on the switch, the reruns, the morning apply and the 00:05 resume all refuse to turn it on. Off: a person's word, stamped.

Tables: accounts, adtool_apply_log, adtool_cpc_blacklist, adtool_number_register, audit, items_api, portal_config

### adtoolCpcListings
Who: **any** · line 20492

Tables: adtool_ads_daily, adtool_campaign_ad_events, adtool_campaign_archive, adtool_intraday_latest, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_today, adtool_listings, adtool_number_register, adtool_orders, adtool_sale_membership_day, adtool_sale_timeline, campaign_ads, campaigns, items_api, items_facts, portal_config, sync_state

### adtoolDepts
Who: **any** · line 20506 · takes `account`

The hourly warm calls raw (route.raw || route.fn), so its hour-long put is the only put for this key. Through fn, the memo's own two-minute put and the warm's put are unordered, and the short one landing second threw the hour away (28 Oct review). raw runs the gates fn runs, then the compute.

Tables: adtool_intraday_latest, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_today, adtool_number_register, adtool_orders, items_api, portal_config, sync_state

### adtoolFlags
Who: **any** · line 14052 · takes `set`

§5 of the 31 Oct brief: the two freshness figures the engine is actually judging on, beside the rows that say what is stored. A key nobody has set still has a figure in force and only the engine knows it, so a settings screen that showed the rows alone would show a blank where there is really a figure. The keys are sent too, so the page need not know their spelling.

Tables: audit, portal_config

### adtoolForecastLab
Who: **any** · line 15545

independence assumption: fleet band = mean ± sqrt(Σ((hi−lo)/2.56)²)·1.28 — labelled approximate on the page

Tables: adtool_cap_days, adtool_descriptors, adtool_forecast, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listings, adtool_model_scores, adtool_number_register, adtool_stages, items_api, portal_config, sync_state, validation_runs

### adtoolHealth
Who: **any** · line 14143

Tables: ads_daily, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_number_register, adtool_orders, campaign_ads, campaigns, portal_config, validation_runs

### adtoolHealthPage
Who: **any** · line 16539

the sampler's cadence in force, read once for this page: both the job schedule above and the today-grain row below print it, and two copies of one timer is how a page comes to contradict itself the day somebody changes the spacing.

Tables: accounts, ad_report_tasks, ads_daily, adtool_ads_daily, adtool_campaign_archive, adtool_cap_days, adtool_decisions, adtool_intraday_ticks, adtool_jobs, adtool_number_register, adtool_orders, adtool_price_day, adtool_reports, alert_log, campaign_ads, campaign_events, campaigns, cpc_live_events, dup_state, items_api, items_facts, keyword_tasks, orders, portal_config, sales_daily, sync_state, validation_runs

eBay: `/sell/finances/v1/transaction`, `/sell/fulfillment/v1/order`

### adtoolHourWindow
Who: **any** · line 15116 · takes `account`, `cohort`, `item_id`

6 Nov (owner): the Overview's "Today hour by hour" chart gets the same period bar as every other advertising page, and the chart follows it. Today stays the live five-minute curve the page already draws (adtoolCommand); any other window is THIS read over the hourly roll-up (adtool_listing_hour — UK hours; orders on each order's own hour, money from the five-minute ad readings scaled to the day eBay published where that day has been published). The hours are added up over every day in the window; `days_with_data` says over how many days, so a thirty-day sum can be read as a typical day. The roll-up starts on 17 Sep 2026.

Tables: adtool_listing_day, adtool_listing_hour, adtool_listing_video, adtool_number_register, adtool_peak_items, portal_config

### adtoolItemCampaigns
Who: **any** · line 21536 · takes `account`, `item_id`, `op`, `q`, `state`, `watch`

THE WATCH, AND IT IS WRITTEN BEFORE THE MEMO IS CONSULTED (owner, 14 Nov). The page sends the account it is showing with every read, and that pushes the watch ten minutes forward; the two-minute job then re-reads that account from eBay for as long as the page keeps asking. It has to happen ahead of the cache: a page sitting on a cache hit would otherwise let its own watch lapse and go quiet while somebody was still looking at it. All accounts sends nothing, which is the quota arithmetic in the watch block's own note.

Tables: accounts, ads_daily, adtool_ads_daily, adtool_campaign_ad_events, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_today, adtool_number_register, adtool_peak_items, adtool_peak_schedule, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, alert_log, campaign_ads, campaign_events, campaigns, cpc_live_events, dup_state, items_api, keyword_tasks, portal_config, sync_state

eBay: `/sell/marketing/v1/ad_campaign/`, `/sell/marketing/v1/ad_campaign/find_campaign_by_ad_reference`

### adtoolListing
Who: **any** · line 14089 · takes `from`, `item_id`, `pattern`, `period`

2 Nov, the owner: "product history page takes a lot of time to get open, make it fast". This was the ONE heavy advertising page with no memo at all, so every open paid for the whole composition and a second look at the same listing paid for it again. It now rides adtKvMemo like every other page, keyed by THE LISTING and the reader's profit class and nothing else, so the key a write has to drop is a key that can be named (adtListingCacheClear). THE GATE IS ABOVE THE CACHE AND MUST STAY THERE: the key carries the caller's profit class, not their role, so a stored answer can never be the thing that decides who may read it. A CALLER THAT ASKS FOR A WINDOW OF ITS OWN IS ANSWERED FRESH (the contra

Tables: adtool_actions, adtool_ads_daily, adtool_campaign_ad_events, adtool_campaign_archive, adtool_decisions, adtool_descriptors, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_hour, adtool_listing_month, adtool_listing_today, adtool_listing_week, adtool_listings, adtool_narratives, adtool_number_register, adtool_peak_items, adtool_peak_schedule, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_revisions, adtool_profiles, adtool_regimes, adtool_sale_membership_day, adtool_sale_timeline, adtool_stages, campaign_ads, campaigns, items_api, portal_config, sync_state

eBay: `/sell/marketing/v1/ad_campaign/find_campaign_by_ad_reference`

### adtoolListingRevisions
Who: **any** · line 14046

24 Dec (owner): the Listing revisions page, the revision agent's track record: the lists it was given (old listings) and the portal's own hand-overs (new listings). Management only; every payload is a read.

Tables: adtool_lr_items, adtool_lr_lists, adtool_orders, adtool_ppc_items, adtool_ppc_protect, adtool_ppc_revisions, items_api

### adtoolLiveSplit
Who: **any** · line 27450 · takes `account`

The hourly warm calls raw (route.raw || route.fn), so its hour-long put is the only put for this key. Through fn, the memo's own two-minute put and the warm's put are unordered, and the short one landing second threw the hour away (28 Oct review). raw runs the gates fn runs, then the compute.

Tables: adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_today, adtool_listings, adtool_number_register, campaigns, items_api, portal_config, sync_state

### adtoolNarrative
Who: **any** · line 17257 · takes `scope`, `scope_id`

Tables: adtool_analyst_calls, adtool_decisions, adtool_descriptors, adtool_listing_day, adtool_listings, adtool_narratives, adtool_number_register, adtool_stages, portal_config, sync_state, validation_runs

### adtoolOverview
Who: **any** · line 20499

Tables: adtool_intraday_ticks, adtool_jobs, adtool_listing_week, adtool_listings, adtool_number_register, adtool_scope_day, items_api, portal_config, sync_state

### adtoolPeak
Who: **any** · line 23024 · takes `account`, `band`

27 Nov (owner): the All day Peak Time page asks with band 'allday' and gets, beside the two lists, every advertised listing that is not on the peak list

Tables: ads_daily, adtool_apply_log, adtool_cpc_blacklist, adtool_intraday_latest, adtool_jobs, adtool_listing_day, adtool_listing_hour, adtool_listing_slot, adtool_listing_today, adtool_listings, adtool_number_register, adtool_peak_items, adtool_peak_rerun, adtool_peak_schedule, adtool_peak_stops, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, adtool_regimes, items_api, portal_config, sync_state

### adtoolPeakAdd
Who: **any** · line 23060 · takes `auto`, `campaign_id`, `hours`, `item_id`, `note`

a write: gated the same way and NEVER cached, and it drops the read cache behind it so the page the user is sent back to already shows what they just did

Tables: adtool_number_register, adtool_peak_items, audit, campaigns, items_api, portal_config

### adtoolPeakCampaigns
Who: **any** · line 23038 · takes `item_id`

WHICH CAMPAIGN should this listing run in (owner, 31 Oct). Gated exactly like the page it belongs to, and NEVER cached: the save checks what it is handed against this same list, so an answer held for a couple of minutes could offer a campaign the save then turns down.

Tables: adtool_number_register, campaigns, items_api, portal_config

### adtoolPeakHold
Who: **any** · line 23272 · takes `hold`, `item_id`

HOLD A LISTING ON OR OFF BY HAND (owner's brief, 31 Oct, §3). A person overruling the pattern for one listing, so it is gated exactly like every other write on this page — the advertising roles, then the page flag — never cached, and written to the audit trail with who did it. It sends nothing. A hold is a wanted state in a column: the only thing that reaches eBay is the quarter-hourly switch, for an account whose own live switch is on, under the ceiling and the refusal rule it has always had.

Tables: adtool_number_register, adtool_peak_items, audit, portal_config

### adtoolPeakNewListingsRun
Who: **any** · line 23179 · takes `days`, `from_day`, `include_today`

the same rule over the last N days, run by hand: the one-off backfill of 29 Nov, and a check

Tables: adtool_cpc_blacklist, adtool_number_register, adtool_peak_items, audit, items_api, portal_config

### adtoolPeakNewListingsUndo
Who: **any** · line 23204 · takes `live_from`, `live_to`

29 Nov (owner): "undo the previous command" — the rows the rule itself added for listings made live on the days named come off the list, stamped as removed by the person asking, so the rule never puts them back. Nothing a person added is touched.

Tables: adtool_number_register, adtool_peak_items, audit, portal_config

### adtoolPeakOwnCampaigns
Who: **any** · line 23190 · takes `account`, `dry_run`, `limit`, `probe`

7 Dec (owner): the backlog of listings on the peak list with no pay-per-click ad, given a campaign of their own each. Management only; dry_run lists what would happen, probe reads one real campaign of the account and changes nothing.

Tables: accounts, adtool_cpc_blacklist, adtool_number_register, adtool_peak_items, adtool_peak_own_campaigns, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_protect, audit, campaign_ads, campaigns, items_api, portal_config

eBay: `/sell/marketing/v1/ad_campaign`, `/sell/marketing/v1/ad_campaign/`, `/sell/marketing/v1/ad_campaign/get_campaign_by_name`

### adtoolPeakProfile
Who: **any** · line 27407 · takes `days`, `item_id`

THE REAL HOURS BEHIND ONE PEAK LISTING (31 Oct, §3's last open item). The Peak page's "data behind this" panel could only ever print the planner's conclusion, because the peak list's own answer carries no hourly figures. This hands back what the evidence probe hands back for ONE listing, from the SAME assembling function the probe calls, so the page and the probe cannot come to show different hours for one listing. It reads and decides nothing.

Tables: adtool_listing_day, adtool_listing_hour, adtool_number_register, adtool_peak_items, adtool_peak_schedule, adtool_regimes, portal_config

### adtoolPeakRemove
Who: **any** · line 23254 · takes `item_id`

the row STAYS, stamped with who took it off and when: that is the archive of the list

Tables: adtool_number_register, adtool_peak_items, portal_config

### adtoolPeakRerun
Who: **any** · line 23226 · takes `band`, `item_id`, `note`

27 Nov (owner): "after the third day those listings are put under the Rerun box, where Management only can decide to run that listing again on the next day". A write, never cached, Management's alone; it names tomorrow as the run day and the strikes start again from it.

Tables: adtool_number_register, adtool_peak_rerun, adtool_peak_stops, audit, items_api, portal_config

### adtoolPlan
Who: **any** · line 18180 · takes `account`, `cohort`

28 Oct: the page this flag is named after is gone and the flag still gates this action. "What to do today" became block 1 of the Overview, the portal's landing page, so turning adtool_page_plan off now takes the six tiles off the first screen anybody sees. The key is deliberately not renamed: a rename would read as unset and turn the action off for everyone.

Tables: accounts, ad_report_tasks, adtool_cap_days, adtool_decisions, adtool_intraday_latest, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_hour, adtool_listing_today, adtool_listing_video, adtool_listing_week, adtool_listings, adtool_number_register, adtool_peak_items, adtool_peak_schedule, adtool_profiles, adtool_stages, items_api, portal_config, sync_state

### adtoolPotentialCpc
Who: **any** · line 27471 · takes `account`

The hourly warm calls raw (route.raw || route.fn), so its hour-long put is the only put for this key. Through fn, the memo's own two-minute put and the warm's put are unordered, and the short one landing second threw the hour away (28 Oct review). raw runs the gates fn runs, then the compute.

Tables: ads_daily, adtool_campaign_ad_events, adtool_intraday_ticks, adtool_jobs, adtool_listings, adtool_number_register, campaigns, items_api, orders, portal_config, sync_state

### adtoolPpcDayReport
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head, Team Lead) · line 14021 · takes `day`, `fresh`, `pdf`

22 Dec (owner): the nightly changes report for the Ads command centre — the stored report of a day (today's composed on demand while the day runs), the list of days, and the PDF on request

Tables: adtool_ads_intraday, adtool_apply_log, adtool_intraday_latest, adtool_jobs, adtool_orders, adtool_ppc_events, adtool_ppc_items, adtool_ppc_night, adtool_ppc_reports, adtool_ppc_revisions, items_api, orders, portal_config

### adtoolPulse
Who: **any** · line 52827 · takes `account`, `day`

Tables: accounts, adtool_number_register, adtool_pulse_plan, portal_config, sync_state

### adtoolPulseRun
Who: **any** (roles named in it: Management, Ops Head) · line 52857

run the job by hand, so the page need not wait five minutes (when the pulse is live this SENDS)

Tables: accounts, adtool_apply_log, adtool_jobs, adtool_listing_day, adtool_number_register, adtool_pulse_plan, portal_config, promo_members, promotions

eBay: `/sell/marketing/v1/ad_campaign/`, `/ws/api.dll`, `Trading ReviseFixedPriceItem`

### adtoolPulseSet
Who: **any** (roles named in it: Management, Ops Head) · line 52839 · takes `key`, `value`

each knob is clamped to a band wide enough to steer and narrow enough that a slipped keystroke cannot ask for a £10 cut or a 2 a.m. peak; the mode is deliberately NOT a knob here

Tables: accounts, adtool_number_register, portal_config

### adtoolRegister
Who: **any** · line 14165 · takes `metric`

`internal` marks the entries that document the plumbing rather than a number a seller reads, so the view can hide them instead of showing them to staff. Nothing is deleted.

Tables: adtool_number_register, portal_config

### adtoolReport
Who: **any** · line 16470 · takes `account`, `day`, `pdf`, `send`

a stored report may predate the law (est. ad profit, fleet and account profit): those keys are stripped on the way out for every role, and winners / losers are RE-SELECTED from the day as it stands now — a stored list was ranked when the job ran (on est. ad profit before the law; before late costs and fees landed after it), so patching its figures would keep the wrong rows under the right heading

Tables: adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listings, adtool_number_register, adtool_reports, items_api, portal_config, sync_state, users

### adtoolRevisionBoard
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head, Team Lead) · line 14038

23 Dec (owner): the Revision updates page

Tables: adtool_ppc_events, adtool_ppc_items, adtool_ppc_protect, adtool_ppc_revisions, items_api

### adtoolRoasTarget
Who: **any** · line 16517 · takes `account`, `set_target`

the page can be opened before the nightly job has ever run; give it the same shape, computed now, rather than a row of "undefined" where the gap and the checkpoint should be

Tables: adtool_fixture, adtool_listing_day, adtool_listings, adtool_number_register, adtool_profiles, adtool_roas, audit, portal_config

### adtoolRunToday
Who: **any** · line 18295 · takes `account`

Tables: adtool_decisions, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_hour, adtool_listing_today, adtool_listing_week, adtool_listings, adtool_number_register, adtool_peak_items, adtool_peak_schedule, adtool_profiles, adtool_stages, items_api, portal_config, sync_state

### adtoolSales
Who: **any** · line 19975 · takes `account`, `batch_on`, `item_ids`, `note`, `op`, `task_id`

seeds adtool_page_sales + the four batch settings before the gate reads them

Tables: adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listings, adtool_number_register, adtool_price_day, adtool_sale_membership_day, adtool_sale_tasks, adtool_sale_timeline, audit, items_api, portal_config, promotions, sync_state

### adtoolSearch
Who: **any** · line 14074 · takes `q`

Tables: adtool_listings, items_api, portal_config

### adtoolSlots
Who: **any** · line 15188 · takes `account`, `category`

the slot page reads orders and sampled hours (both rolled hourly, today included), so its window may end today

Tables: accounts, adtool_ads_intraday, adtool_descriptors, adtool_intraday_ticks, adtool_jobs, adtool_listing_hour, adtool_listings, adtool_number_register, adtool_orders, adtool_profiles, adtool_regimes, campaign_ads, campaigns, items_api, portal_config, sync_state

### adtoolStopToday
Who: **any** · line 17070 · takes `day`, `item_id`, `note`, `op`, `type`

One round trip instead of nine. Every read below is independent of the others, and each used to travel to D1 on its own — the page paid ~10 sequential network hops before it could draw, which is most of why it felt slow, and why the note button's call sat behind them.

Tables: adtool_actions, adtool_carry, adtool_decisions, adtool_intraday_ticks, adtool_jobs, adtool_listing_day, adtool_listing_hour, adtool_listings, adtool_number_register, adtool_rule_scores, items_api, portal_config, sync_state, validation_runs

### adtoolToday
Who: **any** · line 16419 · takes `account`

Phase 1B contract §6: today per listing, every 5 minutes. Hosted by the Command centre's flag; the War room reads it too. {account} narrows it.

Tables: adtool_ads_intraday, adtool_intraday_ticks, adtool_jobs, adtool_listing_today, adtool_number_register, items_api, portal_config, sync_state

### adtoolVideoBoard
Who: **any** · line 27388 · takes `account`

VIDEOS (31 Oct, §4). Memoised exactly as Entire Live Listings is, and for the same reason: the gate runs BEFORE the cache, because the cache key carries the caller's profit class and not the caller's role, so a stored answer can never be the thing that decides who may read the page. The seed runs between the two halves of the gate, because the seed is what puts the page flag there in the first place.

Tables: adtool_intraday_latest, adtool_jobs, adtool_listing_day, adtool_listing_today, adtool_listing_video, adtool_listings, adtool_number_register, items_api, listing_ladder, portal_config, sync_state, traffic_listing

### adtoolWhereIs
Who: **any** · line 14593 · takes `item_id`

Tables: accounts, ads_daily, adtool_ads_daily, adtool_campaign_ad_events, adtool_campaign_archive, adtool_number_register, alert_log, campaign_ads, campaign_events, campaigns, cpc_live_events, dup_state, items_api, keyword_tasks, portal_config, sync_state

### alertMail
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head) · line 40158

Hasib item 7, the read side: the Engine's bells as mail. Management reads every letter; everyone else reads their own inbox. Unhandled first, newest first.

Tables: alert_log

### alertMailResolve
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head) · line 40203 · takes `id`, `note`

One error for "not yours" AND "not there" below mgmt — a distinguishable not-found message let any signed-in user count the org's alert stream by probing ids.

Tables: alert_log

### alertMailResolveAll
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head) · line 40182 · takes `note`, `type`

One press clears a whole type — the CPC rule alone filed 84 letters in a day, and handling them one by one made the mail useless. Same visibility rules as reading.

Tables: alert_log

### aliCheck
Who: **any** · line 46599 · takes `ids`

TRUTH v2 WO-11 §3: the D1 side of the AliExpress duplicate check — supplier-sheet mirror (items_facts sup links), live/ended listings that went through Go-Live, and processed orders. The hunt-records side answers live from Apps Script; the page merges both.

Tables: golive, items_api, items_facts

### allTasksEngine
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 38802 · takes `everyone`, `scope`

Tables: tasks

### asInspect
Who: **mgmt** · line 47561 · takes `account`, `id`, `kind`, `rows`, `tab`

Owner (8 Sept): read-only workbook inspector for Management. Relays the AS wbInspect job (lists a connected workbook's tabs, or the top/tail of one tab) with the server-side SYNC_KEY, so the owner can see whether a Sales Analysis day tab actually exists — the signals engine can only read tabs the business has built. Strictly read-only: wbInspect never writes.

### asRunJob
Who: **sync** · line 47350 · takes `args`, `job`

Ops relay: run one whitelisted Apps Script job (engineRunJob) server-to-server — the AS /exec shows curl an HTML wall, and the editor's Run picker resists automation, so this is the only reliable remote lever. Key-gated on BOTH sides; the key never rides in a browser.

### assignableStaffEngine
Who: **any** · line 45741 · takes `roles`

4 Sept — the last three heavy Apps Script reads, moved to the engine.

Tables: users

### autoMsgConfig
Who: **any** (roles named in it: CS, Management, Ops Head) · line 41705

Auto-message controls (§9-D): the CS agent owns the switchboard — per account, per trigger: on/off, template, delay. Every change lands in the audit trail with a name.

Tables: accounts, auto_msgs, automsg_queue, portal_config

### autoMsgLive
Who: **mgmt** · line 42331 · takes `set`

The arm/disarm switch, one D1 row — Management can throw it from the portal, no deploy.

Tables: audit, portal_config

### autoMsgQueue
Who: **mgmt** · line 42315 · takes `before`, `limit`

Ops eyes on the outbox: what queued, what rendered, what was sent/shadowed/failed — the proof a template reads exactly as intended BEFORE the switch is thrown.

Tables: automsg_queue

### autoMsgSet
Who: **any** (roles named in it: CS, Management, Ops Head) · line 42342 · takes `account`, `delay_min`, `enabled`, `subject`, `template`, `trigger_kind`

CS writes (§9-D, the desk's hands) — SHADOW until CS_WRITE_LIVE='true'. Post-Order lets a seller message the buyer and issue the refund on RETURNS and INQUIRIES; formal CASES only take appeals, so the desk says "open eBay" for those instead of pretending. Every action is audited and belled under the actor's name — a refund is money moving.

Tables: audit, auto_msgs

### backupDump
Who: **sync** · line 47686 · takes `account`, `from`, `limit`, `offset`, `table`, `to`

2 Nov: the sampler's own two tables. Without them "the clock holds nothing" and "eBay is refusing us" are the same thing seen from outside, which is how the fault hid for an hour.

Tables: accounts, ads_daily, ads_today, adtool_listing_hour, adtool_orders, adtool_scope_hour, alert_log, audit, campaign_ads, campaigns, cases, cs_metrics, cs_standards, daily_health, err_log, feedback, feedback_summary, hunt_rows, items_api, items_facts, late_marks, listing_decisions, notif_live, order_processing, orders, promo_members, promotions, sales_daily, sourcing, sync_state, tasks, tracking_inbox, tracking_pulls, trackings, traffic_clock_baseline, traffic_daily, traffic_quota, users, users_snapshot, violations

### backupStamp
Who: **sync** (roles named in it: Management) · line 49122 · takes `fails`, `ok`, `rows`, `tables`

The night trigger reports back here when the Sheets copy is done — KV carries the stamp the battery's freshness check reads, and a failed night letters Management the same morning.

Tables: alert_log, sync_state, users

### bizExtras
Who: **any** (roles named in it: Management, Ops Head) · line 46127 · takes `account`

4 Sept (owner): the numbers the Business overview was missing, in one call — traffic, the advertised count, customer-service load, and returns this month vs last.

Tables: alert_log, campaign_ads, campaigns, cases, items_api, orders, portal_config, traffic_daily

### bizSalesSeries
Who: **any** (roles named in it: Management, Ops Head) · line 38961 · takes `account`, `from`, `grain`, `to`

26 Nov (owner): the Business overview's sales bar chart — a month of days, the last 52 weeks or the last 12 months, all accounts or one. Sold £ is the daily books (sales_daily, every rolled day); orders are counted on the UK trading day from the order ledger, cancelled and not-found orders outside the count. Empty buckets are returned as noughts so the axis never skips a day.

Tables: ads_daily, adtool_intraday_latest, orders, sales_daily, sync_state

### booksAliRefunds
Who: **sync** · line 41385 · takes `account`, `rows`

Tables: ali_refunds

### booksRefundFeed
Who: **sync** · line 41398 · takes `account`

Tables: ali_refunds, book_day_state, cases, cs_auto, items_api, order_book_rows, orders

### booksRefundMode
Who: **sync** · line 41370 · takes `account`, `again`, `ali_sheet`, `mode`, `only`, `reset`

---- the books' refunds (17 Dec 2026) — Apps Script asks, writes, and reports back ----

Tables: book_day_state, portal_config

### booksRefundMonth
Who: **sync** · line 41424 · takes `account`, `before`, `month`

one month of one book, ready to be written into its dashboard or Overall Report

Tables: book_day_state

### booksRefundPut
Who: **sync** · line 41410 · takes `account`, `days`, `kind`, `log`

one month of one book, ready to be written into its dashboard or Overall Report

Tables: book_day_state, book_refund_log

### booksRefundReport
Who: **sync** · line 41435 · takes `account`, `after`, `limit`, `log`

17 Dec (owner): the refund history on the main dashboard — "which buyer got a partial refund and how much, which buyer got a full refund and how much" — on the books' own basis: the day the order was placed, the exact money eBay took, cancelled orders left out. AliExpress refunds received sit beside it, account by account. by:'refund' reads the same list by the day eBay paid the refund, for a page that looks at the last few days.

Tables: book_day_state, book_refund_log

### campaignRemoveItem
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head) · line 51652 · takes `account`, `campaign_id`, `listing_id`

Zain's duplicate fix (req 30, first write path): pull ONE item out of ONE campaign, from the portal, with the actor's name on the event — the honesty rule's other half. SHADOW until ADS_WRITE_LIVE='true' (G-3): records exactly what it would send. Their CPC campaigns are smart-targeting, so DELETE-by-adId is the one write that works everywhere; add/move lands after the shadow period proves this path.

Tables: accounts, campaign_ads, campaign_events, campaigns, dup_state

eBay: `/sell/marketing/v1/ad_campaign/`

### campaignWatch
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head) · line 40946

Zain's campaign watch (req 21/22): campaigns with item counts, live duplicate-ACTIVE list, recent event feed. Advertising Manager + Management only — Team Lead is per-item by §6/Q9 and campaign budgets are account-level spend, so TL stays out of this screen.

Tables: ads_daily, campaign_ads, campaign_events, campaigns, items_api, portal_config, sync_state

### centralFillQueue
Who: **sync** · line 44350 · takes `limit`

pull model (30 Nov): the Apps Script hourly job asks for the queue and posts back what it wrote

Tables: central_fill, golive, hunt_rows, provenance

### centralFillResult
Who: **sync** · line 44353 · takes `results`

Tables: central_fill, sync_state

### centralFillRun
Who: **sync** · line 44365 · takes `run`

Tables: central_fill, golive, hunt_rows, provenance, sync_state

### courierList
Who: **any** · line 49259 · takes `account`

The processor's courier dropdown speaks eBay's own list (A4) — per account, cached weekly.

Tables: accounts

eBay: `/ws/api.dll`, `Trading GeteBayDetails`

### cpcKeywordCandidates
Who: **sync** · line 44633

30 Aug (owner): "after 24 hours of a CPC listing getting live, create a task for Zain to add CPC keyword research and send it to the lister with the CPC Main Potential Revision." The engine names the candidates; Apps Script raises the tasks (dedup lives there).

Tables: campaign_ads, campaigns, golive

### csAutoCloseRun
Who: **any** · line 49414 · takes `account`, `dry_run`, `run`, `switch`

the thank-you rule on demand: dry_run lists what it would do

Tables: accounts, audit, cs_shadow_cases, msg_held, orders, portal_config

eBay: `/ws/api.dll`, `Trading AddMemberMessageAAQToPartner`, `Trading AddMemberMessageRTQ`

### csAutoPreview
Who: **any** (roles named in it: Management) · line 43601 · takes `ids`

Tables: cases, cs_auto, cs_refund_box, cs_stepin, portal_config

eBay: `/post-order/v2/`, `/post-order/v2/cancellation/`, `/post-order/v2/return/`, `/sell/fulfillment/v1/order/`

### csAutoRun
Who: **any** (roles named in it: Management) · line 43158 · takes `confirm`, `dry`, `execute`, `force`, `kind`, `only`, `wait`

a hand-picked LIVE run of named sheet rows: only with the owner's typed word, only refunds, only those IDs

Tables: audit, cases, cs_auto, cs_auto_runs, engine_config, items_api, msg_held, order_book_rows, orders, portal_config

eBay: `/developer/key_management/v1/signing_key`, `/post-order/v2/cancellation/`, `/post-order/v2/return/`, `/sell/fulfillment/v1/order/`, `/ws/api.dll`, `Trading AddMemberMessageAAQToPartner`, `Trading AddMemberMessageRTQ`

### csAutoStatus
Who: **any** · line 43609 · takes `limit`

Tables: cs_auto, cs_auto_runs, portal_config

### csAutoSwitch
Who: **any** (roles named in it: Management) · line 43618 · takes `live`, `watch`

14 Dec 2026 (owner: "Yes, go LIVE" for the midnight cancellations): the CS page's "Buyer cancellations" box — every buyer's cancellation request still open on eBay with the Engine's decision on it, the last week's finished ones, the last run, and the SHADOW / LIVE switch state. The switch itself is csAutoSwitch, pressed by Management on the page.

Tables: audit, portal_config

### csCancelAct
Who: **any** · line 43698 · takes `act`, `confirm`, `ref`

14 Dec 2026 (owner: "if I approve, I should have the acceptance option here so its refund happens — will you refund it automatically or must I come at night?"): Accept / Decline pressed on a row of the Buyer cancellations box. The owner's (or the Team Lead's) own press — the page asks twice — and the Engine answers that one request on eBay at once: re-read on eBay, signed accept (eBay refunds the buyer itself) or decline + the dispatched message, the order book row marked CANCELLED orange (16 Dec 2026; was yellow), the record, the bell. Runs in the background; the box polls csCancelBox.

Tables: audit, cases, cs_auto, cs_auto_runs, engine_config, items_api, msg_held, order_book_rows, orders, portal_config

eBay: `/developer/key_management/v1/signing_key`, `/post-order/v2/cancellation/`, `/ws/api.dll`, `Trading AddMemberMessageAAQToPartner`, `Trading AddMemberMessageRTQ`

### csCancelBox
Who: **any** (roles named in it: Management) · line 43631

14 Dec 2026 (owner: "Yes, go LIVE" for the midnight cancellations): the CS page's "Buyer cancellations" box — every buyer's cancellation request still open on eBay with the Engine's decision on it, the last week's finished ones, the last run, and the SHADOW / LIVE switch state. The switch itself is csAutoSwitch, pressed by Management on the page.

Tables: audit, cases, cs_auto, cs_auto_runs, cs_refund_box, items_api, orders, portal_config, users

### csCancelRepaint
Who: **any** (roles named in it: Management) · line 42807 · takes `dry`, `max`, `start`

16 Dec 2026 (owner: "the cancellation's colour is yellow now — change it to orange"): the rows of the cancellations the Engine accepted on eBay (cs_auto CANCEL · ACCEPT · DONE) that it painted yellow become orange. Only a row that still holds the order and is still the Engine's own yellow (#ffff00) is repainted — a row the team coloured otherwise is left alone. Each tab is read once. dry lists without painting.

Tables: audit, cs_auto, order_book_rows, portal_config

### csCaseLookup
Who: **any** · line 49577 · takes `case_key`, `fast`, `order_id`, `quick`, `tracking`

CASE LOOKUP (owner, 6 Dec 2026): "two search bars at the top — the eBay order number, the tracking number — and under them everything the API has on that order: where it is, when it was delivered, every customer-service message, the buyer's whole history, so a decision can be made from one page." Resolves either number to the order through every table that links them, then reads: the order from eBay itself (Fulfillment getOrder + its fulfilments), the parcel from the global tracking live (and the engine's own trace), the shadow's conversations with that buyer, eBay member messages on the item (Trading GetMemberMessages), the buyer's message headers, eBay cases / returns / INR for the buyer, 

Tables: accounts, buyer_messages, cases, cs_lookup_cache, cs_member_cache, cs_sent_msgs, cs_shadow_cases, feedback, items_api, items_facts, order_book_rows, order_processing, orders, sheet_trackings, track_notify, track_trace, tracking_inbox

eBay: `/sell/fulfillment/v1/order/`, `/ws/api.dll`

### csCaseRefund
Who: **any** · line 42582 · takes `amount`, `case_key`, `dry`, `info`, `qty`, `type`, `undo`

12 Dec 2026 (owner): the Refund box — Full or Partial (amount, quantity) → Midnight month tab + the month's RETURNS & REFUNDS tab

Tables: accounts, cs_case_actions, cs_shadow_cases, golive, item_links, items_api, order_book_rows, order_processing, orders, portal_config, sourcing, tracking_inbox

eBay: `/sell/fulfillment/v1/order/`

### csCaseRefundRetry
Who: **any** · line 42625 · takes `case_key`, `midnight`, `own`, `tidy`

14 Dec 2026 (owner: "resolve whatever the issue is and proceed these smoothly, and show me they are done"): the Refund presses that never landed (every REFUND line of the enquiry failed — the "no tab SAIF BHAI" glitch), re-filed with the presser's own choice (Full / Partial £x / quantity, read back from the failed line). No case_key = the list. Writes the two sheets only — the refund itself is still given on eBay, as on the card.

Tables: accounts, audit, cs_case_actions, cs_shadow_cases, golive, item_links, items_api, order_book_rows, order_processing, orders, portal_config, sourcing, tracking_inbox

eBay: `/sell/fulfillment/v1/order/`

### csCaseReplacement
Who: **any** · line 42515 · takes `case_key`, `dry`, `info`, `qty`, `reason`, `undo`

12 Dec 2026 (owner): the Replacement box on the CS case — info first (what would go), then the row

Tables: accounts, cs_case_actions, cs_shadow_cases, golive, item_links, items_api, order_book_rows, order_processing, orders, portal_config, sourcing, tracking_inbox

eBay: `/sell/fulfillment/v1/order/`

### csDesk
Who: **any** (roles named in it: CS, Management, Ops Head) · line 41630

R5 (Hasib: "update cs live desk … to husnain's system"): a per-user module grant opens this desk for a named person without widening the whole role — the modules column is the same one the screens honor. Refund figures here are LOSSES, never earnings, so the Team-Lead profit strip stays intact.

Tables: buyer_messages, cases, cs_standards, orders, violations

### csEbayNotices
Who: **any** · line 49878 · takes `days`

11 Dec (owner): eBay's own messages across every account, newest first, for the folded box on the CS page

Tables: cases, ebay_notices

### csEbayNoticesBackfill
Who: **any** (roles named in it: Management, Ops Head) · line 49917 · takes `days`

11 Dec (owner): one-off catch-up of eBay's own messages — the last N days of inbox headers per account (2 pages of 100), so the box is not empty on its first day. Owner only; about 12 eBay calls.

Tables: accounts, cs_shadow_cases, ebay_notices

eBay: `/ws/api.dll`

### csFillContext
Who: **any** · line 46517 · takes `order_id`, `q`

the order picker + placeholder auto-fill: ONE order's context from the live truth

Tables: items_api, orders

### csPlaybook
Who: **any** (roles named in it: CS, Management, Ops Head, Order Processor, Team Lead) · line 46445 · takes `tool`

Tables: alert_log, cs_playbook, portal_config

### csPlaybookImport
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 46421 · takes `entries`, `sort_base`, `tool`

————— CS TOOLS AS LIVE DASHBOARDS (owner, 2 Sept) ————— Husnain's three agents (Reply v1.7 · Defense v1.8 · Recovery v1.2) move from sandboxed HTML embeds to native desks. The playbooks live in D1 VERBATIM (seeded from the tools' own DB arrays), are editable in the portal by Management/Ops Head/Team Lead, every use is logged, and the Recovery desk gets a per-order tracker fed by the live order truth.

Tables: alert_log, cs_playbook, portal_config

### csPlaybookSave
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 46461 · takes `cat`, `deactivate`, `flag`, `kw`, `name`, `sort`, `tid`, `tip`, `tool`, `variants`

Tables: alert_log, cs_playbook, portal_config

### csPostOrderAct
Who: **any** (roles named in it: CS, Management, Ops Head) · line 43719 · takes `act`, `carrier`, `case_id`, `case_key`, `note`, `shipped_at`, `tracking`

Tables: accounts, audit, cases

eBay: `/post-order/v2/cancellation/`, `/post-order/v2/inquiry/`, `/post-order/v2/return/`

### csPostOrderBoard
Who: **any** · line 49425 · takes `days`

19 Dec 2026: the team's Done marks are read beside the records, and the listings' titles 90 at a time all at once (they were one database trip after another — up to eleven for a full board)

Tables: cases, cs_po_done, items_api, orders

### csPostOrderDetail
Who: **any** · line 49501 · takes `case_id`

11 Dec (owner): the order behind the record — by its number, else the buyer's order for that item (item-not-received cases come with a blank order id) — and the AliExpress order number from every place that holds it

Tables: accounts, cases, items_api, order_book_rows, order_processing, orders, tracking_inbox

eBay: `/post-order/v2/cancellation/`, `/post-order/v2/casemanagement/`, `/post-order/v2/inquiry/`, `/post-order/v2/return/`

### csPostOrderDone
Who: **any** · line 49464 · takes `case_id`, `case_ids`, `done`

14 Dec 2026 (owner): "bring a Done box in this too — I click it, the system records it and the record moves on". The team's own mark on an eBay cancellation / return / request / case: it leaves the Open list (kept under Done, with who and when, and Bring back). Nothing goes to eBay. It holds only while eBay's status stays the one it was marked on.

Tables: audit, cases, cs_po_done

### csPostOrderProbe
Who: **any** · line 49550 · takes `account`, `url`

Tables: accounts

eBay: `/post-order/v2/cancellation/search`

### csPostOrderSyncNow
Who: **any** · line 49542

Tables: accounts, alert_log, buyer_messages, campaign_ads, campaigns, cases, items_api, late_marks, sync_state, users

eBay: `/post-order/v2/cancellation/`, `/post-order/v2/cancellation/search`, `/post-order/v2/casemanagement/`, `/post-order/v2/casemanagement/search`, `/post-order/v2/inquiry/`, `/post-order/v2/inquiry/search`, `/post-order/v2/return/`, `/post-order/v2/return/search`, `/ws/api.dll`, `Trading GetMyMessages`

### csRefund
Who: **any** (roles named in it: CS, Management, Ops Head) · line 42402 · takes `case_key`

CLAIM before money moves: the conditional UPDATE is the lock — a double-click, a timed-out retry, or a concurrent session finds REFUND_SENT (or 0 changes) and stops. eBay refusal rolls the claim back so a genuinely failed attempt stays actionable.

Tables: accounts, audit, cases

eBay: `/post-order/v2/inquiry/`, `/post-order/v2/return/`

### csRefundBox
Who: **any** · line 43174 · takes `done`, `lite`, `pull`, `recon`, `refs`, `remove`, `undone`

19 Dec 2026: every read of the box closes out a SENDING row no pass can finish and starts the next pass when a pressed row is still waiting (one small read when nothing is sending) — see csRefundBoxRunner. 19 Dec, later: it runs behind the answer, so the page's watch after a Send never waits for it

Tables: alert_log, audit, cases, cs_auto, cs_refund_box, cs_refund_recon_paid, cs_stepin, orders, portal_config

eBay: `/post-order/v2/`, `/post-order/v2/cancellation/`, `/post-order/v2/return/`, `/sell/fulfillment/v1/order/`

### csRefundBoxSend
Who: **any** · line 43334 · takes `bg`, `confirm`, `items`

14 Dec 2026 (owner: "put an Approve and Disapprove option in front of Where it stands — approved here AND written as Approved in the sheet, both places updated"): one Midnight Return Tasks row decided from the refund box. Writes the APPROVAL cell in the tab's own dropdown word (Management → "Approved by M98M", Team Lead → "Approved by Customer Service", or "Disapproved") and a SYSTEM RESULT line naming who decided it in the portal. No money moves here: an approved row joins the 11:30 PM box and goes to eBay only on the owner's Send. Runs behind the screen; the box polls.

Tables: audit, cases, cs_auto, cs_refund_box, portal_config

eBay: `/post-order/v2/cancellation/`, `/post-order/v2/return/`, `/sell/fulfillment/v1/order/`

### csRefundProbe
Who: **any** (roles named in it: Management) · line 43301 · takes `account`, `ref`

15 Dec 2026: eBay answered 404 "resource not found" (errorId 2002) to the owner's Send on an order refund (Yaseen 21-15527-74471). READ-ONLY probes, nothing is sent and no money can move: the order read on both of eBay's hosts, eBay's routing of the refund address on both hosts asked with GET (a GET never refunds), a made-up address on api.ebay.com as the control for what "unknown" looks like there, and the order's sale in the account's Finances. Bodies are cut to the error ids — no buyer data comes back.

Tables: accounts, cs_refund_box, engine_config

eBay: `/developer/key_management/v1/signing_key`, `/sell/finances/v1/transaction`, `/sell/fulfillment/v1/order/`

### csRefundSheetDecide
Who: **any** (roles named in it: Management) · line 43347 · takes `decision`, `id`, `row`

14 Dec 2026 (owner: "put an Approve and Disapprove option in front of Where it stands — approved here AND written as Approved in the sheet, both places updated"): one Midnight Return Tasks row decided from the refund box. Writes the APPROVAL cell in the tab's own dropdown word (Management → "Approved by M98M", Team Lead → "Approved by Customer Service", or "Disapproved") and a SYSTEM RESULT line naming who decided it in the portal. No money moves here: an approved row joins the 11:30 PM box and goes to eBay only on the owner's Send. Runs behind the screen; the box polls.

Tables: audit, portal_config

### csReplacementRepaint
Who: **any** (roles named in it: Management) · line 42706 · takes `dry`

14 Dec 2026 (owner: "in the sheets too, wherever you highlight, change it from yellow to pink"): the replacement rows the case card already painted yellow become pink. Only a row that is still the replacement line (its order number AND a title starting "REPLACEMENT ORDER") and still the Engine's own yellow is repainted; dry lists without painting.

Tables: audit, cs_case_actions, portal_config

### csReplacementVariation
Who: **any** (roles named in it: Management) · line 42748 · takes `budget_ms`, `dry`, `start`

18 Dec 2026 (owner, on the pink replacement rows: "you are not putting the variation — put the variation the buyer bought in its variation cell, on every replacement from now on and on the ones already made"): every replacement row the case card put on an order book gets the variation of its order's line, read live from eBay, in the tab's own variation column. Only an EMPTY cell is written (a cell the team filled is left as it is), only on a row that still holds the replacement line (its order number and a title starting "REPLACEMENT ORDER"), and the pink stays. A listing with no variations gets CS_NO_VARIATION in words, so the cell shows it was looked at. dry lists without writing. Each tab

Tables: accounts, audit, cs_case_actions, cs_shadow_cases, orders, portal_config

eBay: `/sell/fulfillment/v1/order/`

### csReply
Who: **any** (roles named in it: CS, Management, Ops Head) · line 42367 · takes `case_key`, `message`

CS writes (§9-D, the desk's hands) — SHADOW until CS_WRITE_LIVE='true'. Post-Order lets a seller message the buyer and issue the refund on RETURNS and INQUIRIES; formal CASES only take appeals, so the desk says "open eBay" for those instead of pretending. Every action is audited and belled under the actor's name — a refund is money moving.

Tables: accounts, audit, cases

eBay: `/post-order/v2/inquiry/`, `/post-order/v2/return/`

### csShadowBoard
Who: **any** · line 49355 · takes `days`

9 Dec (owner): a box per day — how many orders came in that day, beside its enquiries (orders by UK day, per account)

Tables: buyer_messages, cs_shadow_cases, cs_shadow_meta, cs_shadow_policy, orders, portal_config

### csShadowCase
Who: **any** · line 49956 · takes `case_key`

9 Dec 2026 (owner, the reply-desk redesign): an agent opened the enquiry — it is read here (read_at), and the message is marked read on eBay too (one ReviseMyMessages call, only when eBay still holds it unread), so the Unread count on the page and in Seller Hub agree.

Tables: cs_shadow_cases

### csShadowDecide
Who: **any** · line 49998 · takes `by_action`, `case_key`, `chosen`, `completed`, `decision`, `note`, `policy`, `scope`, `statement`, `text`

owner, 4 Dec 2026: Edit and Approve are separate. 'save' keeps an edited reply without approving it (the enquiry stays pending as 'edited'); 'approve' fixes the text that may then be sent; a policy may be kept at approve time; 'reject' closes it unanswered; 'done' closes it without sending (the team answered, or nothing is owed); 'reopen' undoes a decision that was not sent.

Tables: audit, cs_shadow_cases, cs_shadow_policy

### csShadowEffort
Who: **any** · line 49560

CASE LOOKUP (owner, 6 Dec 2026): "two search bars at the top — the eBay order number, the tracking number — and under them everything the API has on that order: where it is, when it was delivered, every customer-service message, the buyer's whole history, so a decision can be made from one page." Resolves either number to the order through every table that links them, then reads: the order from eBay itself (Fulfillment getOrder + its fulfilments), the parcel from the global tracking live (and the engine's own trace), the shadow's conversations with that buyer, eBay member messages on the item (Trading GetMemberMessages), the buyer's message headers, eBay cases / returns / INR for the buyer, 

Tables: cs_shadow_meta

### csShadowExecute
Who: **any** · line 50094 · takes `case_key`, `media`

10 Dec (owner): nothing approved is held back. A buyer's follow-up sometimes arrives with no item on it; the reply still goes — into the buyer's thread by message id, with the item recovered from the buyer's latest enquiry on this account when eBay wants one.

Tables: accounts, audit, cs_shadow_cases, msg_held, orders, portal_config

eBay: `/post-order/v2/`, `/ws/api.dll`

### csShadowKeySet
Who: **mgmt** · line 50282 · takes `key`, `live`

Tables: audit, portal_config

### csShadowMove
Who: **any** · line 49395 · takes `case_key`, `nature`, `note`

8 Dec 2026 (owner): "if you placed a response in the wrong segment, let me select another and move it there — and it becomes your learning for where this kind fits". The moved category shows everywhere at once; the responder reads every move (csShadowPolicies.moves) and places messages like it the same way from then on.

Tables: audit, cs_nature_learn, cs_shadow_cases

### csShadowPolicies
Who: **cskey** · line 49346

8 Dec (owner): every enquiry the owner moved to another category — the responder learns placement from these

Tables: cs_nature_learn, cs_shadow_policy

### csShadowPolicySet
Who: **any** · line 50266 · takes `active`, `id`, `statement`, `template`

Tables: audit, cs_shadow_policy

### csShadowPush
Who: **cskey** · line 49306 · takes `account`, `cases`, `meta`

---- eBay Customer Service page (CS-SHADOW, 4 Dec 2026) ----

Tables: accounts, audit, cs_shadow_cases, cs_shadow_meta, msg_held, orders, portal_config, track_notify

eBay: `/ws/api.dll`, `Trading AddMemberMessageAAQToPartner`, `Trading AddMemberMessageRTQ`

### csShadowRead
Who: **any** · line 49972 · takes `case_key`

9 Dec 2026 (owner, the reply-desk redesign): an agent opened the enquiry — it is read here (read_at), and the message is marked read on eBay too (one ReviseMyMessages call, only when eBay still holds it unread), so the Unread count on the page and in Seller Hub agree.

Tables: accounts, buyer_messages, cs_shadow_cases

eBay: `/ws/api.dll`

### csStepIn
Who: **any** · line 43402 · takes `check`, `open`, `watch`

13 Dec 2026 (owner): the "Ask eBay to step in" box. {} = the list (and a few seconds of any check still running); {check:'numbers…'} = find and check them; {open:true} = every open item-not-received request. Reads eBay only: nothing here sends anything to eBay.

Tables: cases, cs_stepin, cs_stepin_inbox, cs_stepin_runs, items_api, order_book_rows, orders, portal_config, sync_state, track_trace

eBay: `/post-order/v2/`, `/post-order/v2/casemanagement/`, `/post-order/v2/inquiry/`, `/sell/fulfillment/v1/order/`

### csStepInRefund
Who: **any** · line 43501 · takes `confirm`, `refs`

17 Dec 2026 (owner): "Refund the buyer" on not-delivered item-not-received requests — {refs, confirm:'REFUND'}. Only a person's own press (Management / Team Lead) after the page's confirmation; the Engine never refunds a request by itself. Up to 12 a press, four to eBay at a time; each row is claimed and eBay, the order and the courier are read again first (csStepInRefundOne). The work runs to its end even if the page goes away (waitUntil); the answer waits up to 45 s and the page reads the rest off the box. The RETURNS rows go behind the answer, one at a time.

Tables: audit, cs_auto, cs_stepin, engine_config, items_api, order_book_rows, order_processing, orders, portal_config, track_trace, tracking_inbox

eBay: `/developer/key_management/v1/signing_key`, `/post-order/v2/inquiry/`, `/sell/fulfillment/v1/order/`

### csStepInSend
Who: **any** · line 43466 · takes `confirm`, `refs`, `when`

the owner's send: {refs, when:'tonight'|'now', confirm:'STEPIN'}. Tonight = queued for the 00:01 UK run; now = stepped in at once where eBay's window is already over (a row eBay has not opened yet is queued for its night instead).

Tables: audit, cs_stepin, engine_config

eBay: `/developer/key_management/v1/signing_key`, `/post-order/v2/inquiry/`

### csStepInSet
Who: **any** · line 43526 · takes `auto`, `clear_inbox`, `dismiss`, `dispatch`, `recheck`, `restore`, `template`, `unqueue`

the box's settings and row tools: {auto}, {dispatch}, {template}, {unqueue:[refs]}, {recheck:[refs]}, {dismiss:[refs]}, {clear_inbox}

Tables: audit, cases, cs_stepin, cs_stepin_inbox, items_api, orders, portal_config, track_trace

eBay: `/post-order/v2/casemanagement/`, `/post-order/v2/inquiry/`, `/sell/fulfillment/v1/order/`

### csToolLog
Who: **any** · line 46485 · takes `account`, `case_id`, `order_id`, `tid`, `tool`, `variant_label`

Tables: alert_log, cs_tool_log, portal_config

### csToolStats
Who: **any** · line 46497 · takes `days`, `tool`

the order picker + placeholder auto-fill: ONE order's context from the live truth

Tables: alert_log, cs_tool_log, portal_config

### csUploadImage
Who: **any** · line 50059 · takes `case_key`, `data`, `name`

7 Dec (owner): pictures with a reply. The page shrinks the picture; the Engine puts it on eBay's own picture service (UploadSiteHostedPictures, with the enquiry's account) and hands back the i.ebayimg.com address that the reply then carries. Nothing goes to any buyer here.

Tables: accounts, audit, cs_shadow_cases

eBay: `/commerce/media/v1_beta/image/`, `/commerce/media/v1_beta/image/create_image_from_file`

### dailyReport
Who: **mgmt** · line 51793

Daily report (own dashboard, §9-C): sales_daily in UK business dates. Profit is the books' own identity — T = 0.8 × (order earning − cost), VAT netted, ads in their own column — and the auth gate is the §6 law: only Management/Ops ever see collective profit.

Tables: ads_today, orders, sales_daily

### dayCounts
Who: **sync** · line 47280 · takes `from`

Per-day order/unit counts straight from the orders table (UK days, refunds excluded) — the sheet-filling jobs need day rows, not month totals.

Tables: orders

### deliveryCheckpoints
Who: **any** · line 51386 · takes `date`

1 Oct (owner): the archive — any past day answers exactly as it would have on the day.

Tables: cases, feedback, items_api, orders, portal_config, recheck_notes, trackings

### deptPendingEngine
Who: **any** · line 38763

The board reads, served from the mirror. These MUST agree with the Apps Script versions (R8.gs actionDeptPending_/actionListDesk_) row for row — same department map, same open statuses, same overdue rule — or the fast page would quietly disagree with the slow one.

Tables: keyword_tasks, tasks

### dispatchLive
Who: **any** · line 40401 · takes `account`

DISPATCH, from eBay rather than from the day tabs (19 Aug). The sheet-scanning board had four separate reasons to be wrong at once: it invented ship-by as a flat five days, it only ever scanned the current calendar month (so OVERDUE reset itself to zero every 1st), it counted each line of a multi-line order as its own order, and it called an order dispatched merely because the tracking cell had text in it. Every one of those is answered by the orders table: one row per order, eBay's own ship-by, and eBay's own fulfilment status. LATE means eBay's deadline has passed and eBay has not seen a dispatch. That is the number that costs money, and it is deliberately NOT bounded to a month.

Tables: items_api, orders

### ebayBuyerCoupon
Who: **sync** · line 43034 · takes `account`, `audience_codes`, `budget`, `code`, `confirm`, `description`, `dry`, `end_at`, `from`, `group`, `image_url`, `include_interested`, `item_ids`, `limit`, `listing_ids`, `max_discount`, `message`, `name`, `offset`, `op`, `pct`, `per_user`, `promotion_id`, `schedule_at`

23 Dec 2026 (owner): "mere previous buyers ko 10% ka private coupon ... 15 pound se upar koi item nahi, sale event wala koi item nahi ... kisi page pe lively show nahi hona chahiye ... bahut careful". One sync-keyed door for the whole coupon story on one account; the rules are the pure block above (buyerCouponEligible / buyerCouponBody / buyerCouponAudiences / buyerCouponEmail) so every one of them is a test. audiences — who eBay will let us mail for a COUPON campaign (a Store subscription is needed: 35001 without one). A buyer group the owner made in Seller Hub ("Buyers till December") appears here by name. eligible — the listing set under the two hard rules, judged from our mirror AND eBay

Tables: accounts, audit, items_api, promo_members, promotions

eBay: `/commerce/taxonomy/`, `/sell/marketing/v1/email_campaign`, `/sell/marketing/v1/email_campaign/audience`, `/sell/marketing/v1/email_campaign/report`, `/sell/marketing/v1/item_price_markdown/`, `/sell/marketing/v1/item_promotion`, `/sell/marketing/v1/item_promotion/`, `/sell/marketing/v1/promotion`, `/sell/marketing/v1/promotion/`

### ebayConsentLinkKey
Who: **sync** · line 52091 · takes `account`

29 Oct (owner): "we will perform all operations from here" — connect a NEW selling account with no portal session. Key-gated twins of ebayConsentLinks / ebaySubmitConsent: the link is minted per account row, the single-use code is exchanged by the very same checked path (state must match the row, spent codes refused), and the audit row names the sync key as the actor. Nothing is shown to staff until the account's own data syncs.

Tables: accounts

### ebayConsentLinks
Who: **mgmt** · line 51977

eBay consent flow — now SELF-SERVICE on the Account health screen (mgmt-gated): Hasib opens each link, clicks Allow while signed into that selling account, and pastes the code back. All links use the ZAREENLT application with the EXTENDED scope list (marketing, analytics, finances) — a fresh consent under one app is simpler than five RuNames, and nothing in his sheet automations is touched: their own apps and tokens stay as they are.

Tables: accounts

### ebayFinanceRead
Who: **sync** · line 52242 · takes `account`, `url`

28 Oct (owner): "how much is coming in the next few days, ABRT and Azhar Bhai" — a read-only, sync-keyed window on eBay's own payment truth, so the token never leaves the worker (the same stance as ebayTradeCall). GET only, and only two feeds: the finances feed (signed — funds summary, transactions by status, payouts) and the fulfillment order feed (payment holds with eBay's expected release date). Nothing here can write to eBay.

Tables: accounts, engine_config

eBay: `/developer/key_management/v1/signing_key`

### ebayMarketingRead
Who: **sync** · line 52262 · takes `account`, `body`, `method`, `url`

1 Nov (owner): "is eBay applying the 20% off Promoted Listings Priority fees promotion?" — a read-only, sync-keyed window on the Marketing API, the same stance as ebayFinanceRead: the token never leaves the worker. GET only on campaigns and their ads, report metadata, report tasks and finished reports, plus the one POST that creates a report task (asking eBay for a report changes nothing). Nothing here can create, change, pause or end a campaign, ad, bid or budget.

Tables: accounts

eBay: `/commerce/media`

### ebayMultiBuy
Who: **sync** · line 42900 · takes `account`, `confirm`, `end_at`, `listing_ids`, `name`, `offset`, `op`, `promotion_id`, `rules`, `start_at`, `was`

23 Dec 2026 (owner): "saari ki saari eBay item ke upar, har ek single account ki, jitni item 20 pound se neeche hai" — multi-buy on every listing under £20 on all eight accounts: buy 2 = 10%, 3 = 12%, 4 = 15%, with 5/7/10% as the secondary ladder for the items that cannot carry the first one. The profit check comes FIRST and is the owner's own hard condition ("jin ka profit se neeche ja raha hai... un ke upar multi-buy nahi run karna"), so that judgement is made outside, from measured cost and fee data, and this door only writes the ladder it is handed. Why a route of its own rather than a line on ebayRestCall's allow-list: that door refuses PUT everywhere except the markdown rewrite, delibe

Tables: accounts, audit, items_api

eBay: `/sell/marketing/v1/item_promotion`, `/sell/marketing/v1/item_promotion/`, `/sell/marketing/v1/promotion`

### ebayOrderRefund
Who: **sync** · line 42861 · takes `account`, `amount`, `comment`, `confirm`, `dry`, `order_id`, `reason`

13 Dec 2026 (owner, asked twice): ONE named order refunded from this desk by sync key. Narrow on purpose — one order, never more than eBay says was paid, a typed confirm and an audit row. It does NOT touch the midnight automation: that still refunds only "Approved..." rows from the Midnight sheet, and this writes nothing there.

Tables: accounts, audit, engine_config

eBay: `/developer/key_management/v1/signing_key`, `/sell/fulfillment/v1/order/`

### ebayPushTracking
Who: **sync** · line 40674

Tracking push (V2 req 3, A4) — SHADOW until TRACKING_LIVE='true' (G-3). The carrier comes from eBay's OWN accepted-carrier list (GeteBayDetails, cached 7 days per account in accounts.couriers_json — Hasib's A4 ruling: no manual mapping, ever). The tracking number's format nominates a candidate; the list decides the exact enum eBay accepts.

Tables: accounts, trackings

eBay: `/sell/fulfillment/v1/order/`, `/ws/api.dll`, `Trading GeteBayDetails`

### ebayRestCall
Who: **sync** · line 52146 · takes `account`, `body`, `method`, `path`

31 Oct (owner): every listing of a connected account into its dynamic General campaign — read campaigns + ads, create a campaign, add ads by listing id. No pause/delete here.

Tables: accounts, campaigns

eBay: `/sell/marketing/v1/ad_campaign/`

### ebaySetRefreshToken
Who: **sync** · line 51994 · takes `account`, `app_id`, `cert_id`, `refresh_token`

Reuse path: Hasib's existing sheet-automation projects already hold per-account refresh tokens — paste one in and this stores it, then proves it by minting an access token and reading one order. If eBay rejects the scopes, the error says so and the consent-link fallback still exists.

Tables: accounts

eBay: `/sell/fulfillment/v1/order`

### ebaySubmitConsent
Who: **mgmt** · line 52351 · takes `account`, `code`

Everything checkable happens BEFORE the exchange — the consent code is single-use, and burning it on a bad submit loses the whole click-through. The state parameter carries the account the link was minted for; a URL pasted into the wrong row is refused, not silently bound to the wrong eBay identity.

Tables: accounts, audit

eBay: `/sell/marketing/v1/ad_campaign`

### ebaySubmitConsentKey
Who: **sync** · line 52100

29 Oct (owner): a row was created under a misspelt name ("Rabia Masoof") before the account ever consented. Drops an accounts row ONLY while it holds no token and is switched off — a connected account can never be removed this way. Audited.

### ebayTradeCall
Who: **sync** · line 52027 · takes `account`, `call`, `category`, `xml`

27 Sept (Hasib): eBay UK now refuses 'Model' as a variation-specific name, and the listing form's only "rename" is delete-and-recreate — blocked once units have sold. The one in-place cure is Trading ReviseFixedPriceItem with Variations.ModifyNameList, which keeps the item number and every sold/watch/search figure. This lets the build session drive that flow with the engine's own token — the token itself never leaves the worker (the same stance that keeps oauth_ref out of backupDump). GetItem + ReviseFixedPriceItem + read-only GetSellerList (the full-catalogue variation sweep), UK site, plus the read-only taxonomy aspect probe that proves the new name is custom, not one eBay has reserved.

Tables: accounts

eBay: `/commerce/taxonomy/v1/category_tree/3/get_item_aspects_for_category`, `/ws/api.dll`

### ebayVideoUpload
Who: **sync** · line 52306 · takes `account`, `data_b64`, `description`, `offset`, `op`, `size`, `title`, `total`, `video_id`

22 Nov (owner): "upload video to my items on eBay through the API" — the WRITE half of the media story whose read half has run since 31 Oct (adVideoThumbFetch reads this same /commerce/media path for the video sweep). Three ops on one sync-keyed route, the same stance as its siblings: the token never leaves the worker. create — declares {title, size} (classification ITEM) and returns eBay's new video id. eBay answers 201 with an EMPTY body and the id in the Location header, which is why ebayRestFetch now carries `location` back. part — the file, base64 inside the JSON envelope (the router reads JSON and nothing else). Decoded here, sent to eBay as application/octet-stream. The first real run

Tables: accounts, audit

eBay: `/commerce/media/v1_beta/video`, `/commerce/media/v1_beta/video/`

### engineHealth
Who: **mgmt** · line 38654

Apps Script pushes its USERS + accounts registry here after every change, so the edge's role/module truth is at most one change behind the Portal DB.

Tables: sync_state

### enginePing
Who: **public** · line 38630

liveness — also what the client transport uses to decide Engine vs fallback

### errLogRead
Who: **mgmt** · line 45553 · takes `action`, `email`, `limit`

11 Sept: the refusal ledger — what error did the portal actually give whom. Mgmt only.

Tables: alert_log, err_log, portal_config

### feedbackBoard
Who: **any** (roles named in it: CS, Management, Ops Head, Team Lead) · line 41134 · takes `account`

Review 4: the Feedback board — his Seller Hub card, all accounts, plus every comment.

Tables: feedback, feedback_summary, items_api

### financeRefundBackfill
Who: **mgmt** · line 51855 · takes `account`, `apply`, `from`, `limit`, `probe`, `to`

16 Dec 2026 (owner: "fix the books' refund figures"): the one-time repair of what the 6-day reach and the twice-counted fee credit left in the books (FIN_REFUND_WALK_DAYS says both). ONE account a call. It reads that account's own eBay Finances ledger, every SALE and every REFUND since `from` (GET only: nothing is sent to eBay and no money moves), and puts each order created since `from` (and before `to`, if given) right: refunded = the sum of its REFUND amounts, refunded_at = the last one's date, and on a refunded order fees = its SALE's own fees. Then the books' Returns on those orders' days, and the ad tool's queue of days owed a re-roll. DRY unless apply is true: the dry run says what wo

Tables: accounts, audit, engine_config, orders, portal_config, sales_daily

eBay: `/developer/key_management/v1/signing_key`, `/sell/finances/v1/transaction`

### fundsSummary
Who: **mgmt** · line 47227 · takes `force`

30 Aug (owner): "show the amount currently in the account — your funds". eBay's own seller_funds_summary, per account, signed like every finances call. Cached ten minutes in HOT so the overview never hammers eBay; force:true refetches.

Tables: accounts, engine_config

eBay: `/developer/key_management/v1/signing_key`, `/sell/finances/v1/seller_funds_summary`

### getPublicConfig
Who: **public** (roles named in it: Advertising Manager, CS, Item Lister, Listing Manager, Management, Ops Head, Order Processor, Pricing, Product Hunter, Team Lead) · line 38636

SIGN-IN INDEPENDENCE (24 Aug outage): the Apps Script /exec started walling anonymous requests, which took the whole TEAM's sign-in down — whoami and the public config lived only there. Both now live here too, so the portal signs people in and routes them with the Engine alone; Apps Script becomes a data backend, not a front door.

### goliveRecord
Who: **sync** · line 44675 · takes `account`, `ali_link`, `at`, `by`, `campaign_type`, `item_id`, `lister`, `title`

30 Aug (owner): the go-live desk "will save that data in its database". A permanent record the moment an Item ID goes live - title, the hunt's AliExpress link, who listed and who published - so order screens can hand the processor a buying link BEFORE the Central Main Sheet row is filled. Insert-or-refresh by item.

Tables: golive, golive_campaign, hunt_rows, portal_config, provenance, sourcing

### heldBackfill
Who: **mgmt** · line 50208 · takes `dry_run`

12 Dec 2026 (owner: "yes, add the older ones"): tracking-page messages that ended FAIL before every failure was held are put into Held for Seller Hub — the newest failed copy per order and option, only when that order+option was never sent or held since, the order is not cancelled and is still inside the 30-day message window. dry_run counts only.

Tables: audit, msg_held, orders, track_notify

### heldMsgDone
Who: **any** · line 50239 · takes `how`, `id`

a person sent it from Seller Hub (how: 'sent'), or it is no longer wanted (how: 'drop')

Tables: audit, cs_shadow_cases, msg_held, track_notify

### heldMsgList
Who: **any** · line 50194

11 Dec (owner): the messages eBay's API refused, waiting for Seller Hub — newest first, plus the last ones done

Tables: cs_shadow_cases, msg_held, orders, track_notify

### heldMsgNext
Who: **cskey** · line 50247 · takes `account`

the browser helper in a signed-in eBay session: the next held message for one account (claimed for 10 minutes)

Tables: msg_held

### heldMsgResult
Who: **cskey** · line 50258 · takes `detail`, `id`, `ok`

Tables: audit, cs_shadow_cases, msg_held, track_notify

### hiBoard
Who: **any** · line 50617

===================== Hunting intelligence (hi*) — 19 Dec 2026 =====================

Tables: adtool_listing_day, adtool_listings, hi_candidates, hi_keywords, hi_meta, hi_rules, hi_scan_log, hi_supplier_cands, hi_time, hunt_rows, item_links, items_api, policy_violations, supplier_items, supplier_links

### hiCandidate
Who: **any** · line 50623 · takes `item_id`

24 Dec: every reading says what it is to this listing (identical / close / title / different), best first; pic_url opens AliExpress's own picture results for this photo (it lapses after a while on their side)

Tables: adtool_listing_day, adtool_listings, hi_candidates, hi_keywords, hi_rules, hi_sightings, hi_snap, hi_supplier_cands, hunt_rows, item_links, items_api, policy_violations, portal_config, supplier_items, supplier_links, sync_state

### hiDecide
Who: **any** · line 50773 · takes `hunt_id`, `item_id`, `status`

Tables: hi_candidates, portal_config

### hiFresh
Who: **any** · line 50700 · takes `preset`

22 Dec: New & selling (UK listings under 60 days old already selling 10+) and the season calendar

Tables: adtool_listing_day, adtool_listings, hi_candidates, hi_keywords, hi_meta, hi_rules, hi_scan_log, hi_supplier_cands, hi_time, hunt_rows, item_links, items_api, policy_violations, supplier_items, supplier_links

### hiKeywordAdd
Who: **any** · line 50646 · takes `category`, `kw`, `kws`

20 Dec 2026 (owner: "build all 10" — "I put new keywords in and it generates no research"): research one phrase NOW — keyword saved (hunter keywords lead the hourly queue from then on), eBay searched (2 calls), the sold counts of its top 20 listings read five at a time, and the scored listings returned. A phrase scanned in the last 6 hours is not searched again; only its unread listings are read.

Tables: hi_keywords, portal_config

### hiKeywordSet
Who: **any** · line 50760 · takes `active`, `category`, `kw`, `remove`, `rescan`

Tables: hi_keywords, portal_config

### hiKpis
Who: **any** · line 50802

a hunter sees the fleet line and their own row; Management, Ops Head and the Team Lead see every hunter

Tables: hi_outcomes, hi_time, hunt_rows

### hiOutcomeBoard
Who: **any** · line 50845

Tables: hi_outcomes

### hiReaderQueue
Who: **splkey** · line 50978

the office-PC reader: which candidates to search on AliExpress, and what it found

Tables: hi_candidates, hi_keywords, hi_meta, hi_rules, hi_supplier_cands, portal_config

### hiReaderReport
Who: **splkey** · line 50984 · takes `cands`, `item_id`, `robot`, `searched_for`

Tables: hi_candidates, hi_meta, hi_supplier_cands, portal_config

### hiResearch
Who: **any** · line 50669 · takes `category`, `deep`, `kw`, `preset`

20 Dec 2026 (owner: "build all 10" — "I put new keywords in and it generates no research"): research one phrase NOW — keyword saved (hunter keywords lead the hourly queue from then on), eBay searched (2 calls), the sold counts of its top 20 listings read five at a time, and the scored listings returned. A phrase scanned in the last 6 hours is not searched again; only its unread listings are read.

Tables: adtool_listing_day, adtool_listings, ha_jobs, hi_candidates, hi_keywords, hi_meta, hi_outcomes, hi_rules, hi_scan_log, hi_sellers, hi_sightings, hi_snap, hi_supplier_cands, hi_time, hi_tp, hunt_rows, item_links, items_api, orders, policy_violations, portal_config, provenance, supplier_items, supplier_links

eBay: `/buy/browse/v1/`

### hiRulesSave
Who: **any** (roles named in it: Management, Ops Head) · line 50787 · takes `preset`, `reset`, `rules`

Tables: hi_rules, portal_config

### hiRunNow
Who: **any** (roles named in it: Management, Ops Head) · line 50851 · takes `job`

hunt auto-fill: the hunter gives the prime eBay link + the AliExpress link; the eBay side fills at once, the rest (AliExpress reading, backups, title + description writing) comes back from the hourly pass in Hasib's Chrome

Tables: adtool_listing_day, adtool_listings, ha_jobs, hi_candidates, hi_keywords, hi_meta, hi_outcomes, hi_rules, hi_scan_log, hi_sellers, hi_sightings, hi_snap, hi_tp, hunt_rows, item_links, items_api, orders, policy_violations, provenance, supplier_items, supplier_links

eBay: `/buy/browse/v1/`

### hiScorecards
Who: **any** · line 50811 · takes `hunt_ids`

Tables: adtool_listing_day, adtool_listings, hi_candidates, hi_meta, hi_rules, hi_snap, hunt_rows, item_links, items_api, policy_violations, supplier_items, supplier_links

eBay: `/buy/browse/v1/`

### hiSeasons
Who: **any** · line 50743 · takes `m`

Tables: hi_candidates, hi_keywords, hi_meta, hi_rules, hi_tp, hunt_rows, item_links, items_api, supplier_items, supplier_links

### hiSellerSet
Who: **any** · line 50722 · takes `mine`, `seller`, `status`

an eBay seller name, or a link that carries one (ebay.co.uk/usr/<name>, /str/<name>, ?_ssn=<name>)

Tables: hi_candidates, hi_meta, hi_rules, hi_scan_log, hi_sellers, portal_config

eBay: `/buy/browse/v1/`

### hiSellers
Who: **any** · line 50716 · takes `fresh`

Tables: hi_candidates, hi_rules, hi_sellers, hunt_rows, item_links, items_api, supplier_items, supplier_links

### hiTimeMark
Who: **any** (roles named in it: Order Processor) · line 50817 · takes `hunt_id`, `phase`, `token`

Tables: hi_time, portal_config

### hiTpGet
Who: **any** · line 50749 · takes `kw`, `kws`, `queue`

a keyword with no read yet and none on its way gets one queued now (a hunter is looking at it)

Tables: ha_jobs, hi_tp, portal_config

### hiWatchers
Who: **any** · line 50837 · takes `kind`

Tables: adtool_listings, hi_candidates, hi_sightings, items_api, orders

### hiWinners
Who: **any** · line 50709 · takes `preset`, `q`

24 Dec 2026: the drop-ship winners (30 sold in 15 days or 60 in 30, sellers under the ceiling), the drop-ship sellers themselves, and a hunter's own watch / ignore / "open this seller's shop now"

Tables: adtool_listing_day, adtool_listings, hi_candidates, hi_keywords, hi_meta, hi_rules, hi_scan_log, hi_supplier_cands, hi_time, hunt_rows, item_links, items_api, policy_violations, supplier_items, supplier_links

### huntAutofill
Who: **any** · line 50864 · takes `ali_url`, `ebay_url`, `kw`

hunt auto-fill: the hunter gives the prime eBay link + the AliExpress link; the eBay side fills at once, the rest (AliExpress reading, backups, title + description writing) comes back from the hourly pass in Hasib's Chrome

Tables: ha_jobs, hi_meta

eBay: `/buy/browse/v1/`, `/ws/api.dll`, `Trading GetItem`

### huntAutofillJob
Who: **any** · line 50928 · takes `job_id`

19 Dec: result_json is {fields, src, tp}; older jobs stored the fields object alone

Tables: ha_jobs

### huntAutofillQueue
Who: **splkey** · line 50950 · takes `claim`, `kind`, `limit`

claim: the watcher on the office PC takes jobs the moment they land; a run that dies leaves its claim, which lapses after 15 minutes so the job is taken again

Tables: ha_jobs

### huntAutofillReport
Who: **splkey** · line 50971 · takes `job_id`

the office-PC reader: which candidates to search on AliExpress, and what it found

Tables: ha_jobs, hi_tp

### huntDecideMark
Who: **any** (roles named in it: Management, Ops Head) · line 47636 · takes `clear`, `decision`, `hunt_id`

12 Dec 2026 (owner: "I press Approve ten times and it all comes back"). The decision is written to the HUNTING_DB sheet by Apps Script, whose single global lock was held by engine order-book writes and the signals scan — ten decideHunt calls in a row answered "the hunting sheet is busy" and the queue (read from THIS mirror) showed the card again every time. The page now marks the mirror row the moment the approver decides, then keeps retrying the sheet write in the background until it lands (same pattern as the Send page's queue). The mark only touches `status`; `vals` keeps the sheet's last synced truth, so a mark can be undone only while the sheet still says pending — once the sheet write 

Tables: alert_log, hunt_rows, portal_config

### huntInflightIds
Who: **sync** · line 47679

Tables: hunt_rows

### huntPendingSendHeld
Who: **sync** · line 47662 · takes `ids`

12 Dec 2026: the PENDING_SEND tab on the sheet keeps a row when its delete after a Send loses the lock, so the Send page counted 17 "pending" items that every one already had a listing task. The sheet's sweep asks here which of its pending ids already hold a listing_new task, and drops those.

Tables: tasks

### huntQueueEngine
Who: **any** (roles named in it: Management, Ops Head, Product Hunter, Team Lead) · line 44921 · takes `status`

early mirror rows flattened this array to a string — the queue must never crash on it

Tables: alert_log, hunt_rows, portal_config, tasks, users

### huntReasonsEngine
Who: **any** (roles named in it: Management, Ops Head) · line 45686

Tables: alert_log, portal_config

### huntShadowReport
Who: **any** (roles named in it: Management, Ops Head) · line 46067 · takes `from`

4 Sept (owner): the case scoreboard behind the service metrics — requests (returns), disputes, item-not-received and item-not-as-described, per account, over four windows. INAD = a RETURN whose reason is a seller-fault (damaged / defective / not-as-described).

Tables: alert_log, hunt_shadow, portal_config

### huntShadowScan
Who: **sync** · line 46064 · takes `limit`, `reset`

D1-primary hunt-submit SHADOW — scan + report (owner spec 4 Sept). Read-only shadow.

Tables: alert_log, hunt_rows, hunt_shadow

### huntSourcingFillRun
Who: **any** · line 49224 · takes `hunt_id`, `item_id`, `rounds`

5 Dec: run the hunt-link adoption by hand — one item ({item_id[, hunt_id]}) or the whole sweep; answers with how many items still have a slot the hunt could fill.

Tables: hunt_rows, provenance, sourcing, sync_state

### inboxPeople
Who: **any** · line 46231

Tables: users

### inboxPoll
Who: **any** · line 46319 · takes `since`

the one-time (re-runnable) migration: Apps Script pushes MESSAGES rows; msg_id upsert keeps read/hidden state fresh, and the touched threads get their heads rebuilt.

Tables: alert_log, inbox_messages, portal_config

### inboxSend
Who: **any** · line 46291 · takes `body`, `to`

Tables: alert_log, inbox_messages, inbox_threads, portal_config, users

### inboxThread
Who: **any** · line 46266 · takes `before`, `with`

opening the page IS the read receipt — one indexed UPDATE, not a per-row loop

Tables: alert_log, inbox_messages, portal_config

### inboxThreads
Who: **any** · line 46240

Tables: alert_log, inbox_messages, inbox_threads, portal_config

### itemImages
Who: **any** · line 42290 · takes `item_ids`, `order_ids`

Images live in items_api (the engine's own eBay truth); the day tabs never carried an Image Link column, so the Orders screen asks by ORDER NUMBER and Signals asks by ITEM — one cheap indexed read either way, any signed-in role (a product photo is not PII).

Tables: items_api, orders

### itemPnl
Who: **any** · line 40314 · takes `account`, `from`, `to`

Tables: ads_daily, items_api, orders

### itemRisk
Who: **any** (roles named in it: CS, Management, Ops Head, Order Processor, Product Hunter, Team Lead) · line 41163 · takes `account`

Owner (5 Sept): the risk board (returns · item-not-received · late-tracking) opens to Product Hunters and Order Processors too — hunters watch which products they sourced are coming back, processors own the late-tracking. Refund £ here is a RETURN LOSS, not earnings, so it carries no profit-gating.

Tables: cases, golive, hunt_rows, item_risk_ack, items_api, items_facts, late_marks, orders, provenance, sourcing, trackings

### itemRiskAck
Who: **any** (roles named in it: CS, Management, Ops Head, Order Processor, Product Hunter, Team Lead) · line 41328 · takes `key`, `keys`, `note`, `tab`

26 Nov (owner): acknowledging a product on the Product Returns board — one key or many at once, one comment, the latest word per key winning

Tables: item_risk_ack

### keywordBoard
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 46623

TRUTH v2 WO-09: the keyword-doc queue. Zain sees his own once opens_at passes; Management sees everything including Scheduled. All timestamps UTC ISO from D1 itself.

Tables: alert_log, keyword_docs, keyword_tasks, portal_config

### keywordDecide
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 46645 · takes `doc_link`, `id`, `outcome`

WO-08 ✕ action: pause ONE CPC ad by listing id. User-triggered only — never called by any cron/sync path (R10). COST_PER_SALE campaigns have no pause-per-ad on eBay; refused here.

Tables: alert_log, keyword_docs, keyword_tasks, portal_config

### ladderCall
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head) · line 41974 · takes `item_id`

Tier-2 step 2: after the product revision Zain sends it to VIDEO — the lister adds a video on the eBay listing and records the link here.

Tables: ladder_decisions, listing_ladder

### ladderDecide
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head) · line 41919 · takes `comment`, `decision`, `desc_keywords`, `item_id`, `stage`, `tier`, `title_keywords`

Zain's verdict. "he will have to must upload a proper keyword there" — a REVISION without title keywords is refused; the tier picks the lister's clock (T1 = 2 days, T2 = parkable).

Tables: ladder_decisions, listing_ladder

### ladderFinal
Who: **any** (roles named in it: Management, Ops Head) · line 42135 · takes `item_id`, `note`, `verdict`

Tables: listing_ladder

### ladderFinalQueue
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 42116

Zaid's desk: the 20-day arrivals with the whole story — sales windows, every research version, every decision and keyword set, the video. He keeps, revises again, or ends it.

Tables: items_api, ladder_decisions, listing_ladder, listing_research, orders

### ladderHistory
Who: **any** · line 42161 · takes `item_id`

============ FAST order processing (owner, 10 Sept: "trackings and cost and aliexpress order numbers accepted very fastly … updates the sheet within seconds") ============ One engine write: D1 instantly (the portal's own record + the per-LISTING ali-link memory), then the v19 bridge stamps the day tab inline — typically 2–6 s end to end, never the 25 s lock queue. A bridge miss is marked PENDING and swept every 15 minutes until it lands.

Tables: items_api, ladder_decisions, listing_ladder, listing_research, orders

### ladderPark
Who: **any** (roles named in it: Advertising Manager, Item Lister, Listing Manager, Management, Ops Head) · line 41963 · takes `item_id`

Tier-2 park: "when he clicks it his work is done". The lister (or their manager) parks the item; it waits on Zain's page until he calls the revision in.

Tables: listing_ladder, users

### ladderQueue
Who: **any** (roles named in it: Advertising Manager, Listing Manager, Management, Ops Head, Team Lead) · line 41876 · takes `page`

12 Oct (owner): never show a listing eBay has ended — the sweep in ladderWatch closes these rungs within the hour, and this keeps them off the desk in the meantime.

Tables: items_api, ladder_decisions, listing_ladder, listing_research, orders

### ladderResearch
Who: **any** · line 42105 · takes `item_id`

Zaid's desk: the 20-day arrivals with the whole story — sales windows, every research version, every decision and keyword set, the video. He keeps, revises again, or ends it.

Tables: ladder_decisions, listing_research

### ladderResearchRekey
Who: **sync** · line 42094 · takes `account`, `item_id`, `task_id`

Tables: listing_research

### ladderResearchSave
Who: **any** (roles named in it: Advertising Manager, Item Lister, Listing Manager, Management, Ops Head, Team Lead) · line 42045 · takes `account`, `changes_note`, `data`, `item_id`, `kind`

The keyword/SEO research — one row per submission, EVERY version kept ("keep the archive").

Tables: listing_ladder, listing_research

### ladderResearchSaveSync
Who: **sync** · line 42073 · takes `account`, `changes_note`, `data`, `item_id`, `kind`, `submitted_by`

11 Sept: the SAME save, sync-authed, so the Apps Script relay (saveListingResearch) can land a lister's research even when their browser's direct engine call is failing on a bad night. AS passes submitted_by. Identical body to ladderResearchSave otherwise.

Tables: listing_ladder, listing_research

### ladderSchema
Who: **any** · line 41748

Tables: portal_config

### ladderSchemaSet
Who: **mgmt** · line 41761 · takes `columns`

============ THE 7-DAY REVISION BOARD (owner, 14 Oct) ============ "Make the 7-day revision page with proper representation — the item lister will work there and add the status, and management can see the update and the status of the revision; when the lister says it is done, revision done." One row per listing that has reached the 7-day mark, carrying its WHOLE journey rather than one desk's slice of it: the Advertising Manager's decision, the revision task that decision raised, every status the lister has posted against it, and the management decision at the end. The stage is computed here, once, so every reader — lister, manager, owner — is looking at the same word for the same thing. dec

Tables: portal_config

### ladderVideo
Who: **any** (roles named in it: Advertising Manager, Item Lister, Listing Manager, Management, Ops Head) · line 41998 · takes `item_id`, `link`, `op`

Tier-2 step 2: after the product revision Zain sends it to VIDEO — the lister adds a video on the eBay listing and records the link here.

Tables: listing_ladder, users

### ladderVideoList
Who: **any** · line 42035

The keyword/SEO research — one row per submission, EVERY version kept ("keep the archive").

Tables: items_api, listing_ladder

### listDeskEngine
Who: **any** (roles named in it: Advertising Manager, Listing Manager, Management, Ops Head, Team Lead) · line 45568

Tables: accounts, alert_log, portal_config, sync_state, tasks

### listingArchiveEngine
Who: **any** (roles named in it: Item Lister, Listing Manager, Management, Ops Head, Team Lead) · line 45447

Tables: provenance, tasks, users

### listingArchiveRow
Who: **any** (roles named in it: Item Lister, Listing Manager, Management, Ops Head, Team Lead) · line 45500 · takes `task_id`

23 Nov (owner): ONE archive row's record, read when the person opens its Details — the §8.2 hunt-form pack the lister was handed (21 Nov: "the previous details — the item's supplier, its links, the previous sourcing suppliers, all of it") plus the LIVE supplier record, in the same per-slot source order the Product sourcing card uses: portal save → Main Sheet → go-live record → hunt form. WHAT IS DELIBERATELY NOT HERE: any cost or earning. Supplier NAMES and LINKS are not money; ali_cost / oe together reconstruct profit, which is why stripItem withholds them from a lister, and that rule stands — this carries none of those fields, and a REVISION's own details prose (management's reasoning, rou

Tables: golive, hunt_rows, items_facts, provenance, sourcing, tasks, users

### listingCorrectionRaise
Who: **any** · line 45386 · takes `draft_link`, `note`, `task_id`

the lister is whoever did the work: the person the draft came FROM when it sits with go-live, else the person it is assigned to

Tables: alert_log, audit, listing_corrections, portal_config, tasks

### listingCorrectionResolve
Who: **any** · line 45422 · takes `how`, `task_id`

a lister may also close a sheet-side return of his own by resending — recorded here so the page clears at once instead of waiting for the mirror to show the new draft flag

Tables: alert_log, listing_corrections, portal_config, tasks

### listingCorrections
Who: **any** (roles named in it: Item Lister) · line 45375 · takes `lister`

══ LISTING CORRECTIONS (owner, 26 Nov: "I am sending listings back to the listers to update them, but they cannot send them back — make a listing correction page: management sees every lister's listings that need correction, each lister sees his own") ═══════════════════════════════════════ Until now a listing could be sent back ONLY from the go-live desk, and only while it sat there as a draft (goLiveReturn); it came back to the lister as a plain Working task with the note buried in the comments, and nothing on either side said "this needs correcting". Two sources now feed one answer: the sheet's own "[stamp] Name returned: note" lines (what goLiveReturn and an approver's Return write) and 

Tables: alert_log, listing_corrections, notif_live, portal_config, tasks, users

### listingLoad
Who: **any** · line 44959

Owner (18 Oct): "in Hunt approvals I need how many new listings are currently assigned to someone, how many for which account, with the breakdown of pending tasks and the dates — so I can check it when approving items." The listing_new workload straight from the task mirror: every OPEN task, plus the last 60 days of finished ones so an approved hunt in the archive can say "assigned on → due → listed on". The hunt id rides in each task's details JSON (the approval writes it there); statuses are the TASKS tab's own words, verbatim.

Tables: tasks, users

### listingPipeline
Who: **any** · line 44599

30 Aug (owner): "show in listings main dashboard how many dummy listings got live - for General, Dynamic and CPC, with different time windows." The go-live desk's own records joined with each item's campaign family.

Tables: golive, items_facts

### listingTaskCard
Who: **any** (roles named in it: Listing Manager, Management, Ops Head, Team Lead) · line 45643 · takes `task_id`

23 Nov (owner): the Listing desk opens a lister's stuck task and shows the LISTING itself — the §8.2-limited job card the lister was handed, the task's own comment trail (the "why is this sitting here"), the dates, and the hunt it came from. can_act is decided HERE so the desk can never offer Take back / Delete to a role the sheet would refuse. The details JSON is {hunt_id, limited:{...}} (huntAppendTask_), so the pack lives under .limited.

Tables: hunt_rows, tasks, users

### marketingBoard
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head) · line 41052 · takes `account`, `status`, `type`

Review 4: the Marketing board — every sale event on every account, coverage, and the 14-day-eligible list.

Tables: items_api, items_facts, promotions

### mgmtOverview
Who: **mgmt** · line 43791

The Management overview in one read (§9-C "per-department overview", the parts with real data behind them tonight): collective KPIs, per-account pulse, advertising vs the SOP ROAS-5 target, live health, confirmed duplicates and the worst loss items. Sections whose feeds land in Phase D (returns/cases, staff) stay on their own screens — no fake numbers.

Tables: accounts, ads_daily, campaigns, dup_state, items_api, items_facts, orders, sales_daily

### mgmtPendingEngine
Who: **any** (roles named in it: Management, Ops Head) · line 44450

R8-6 (engine half): what waits on management, one call.

Tables: alert_log, listing_decisions, price_watch

### mgmtPendingEngine2
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 45753

4 Sept — the last three heavy Apps Script reads, moved to the engine.

Tables: alert_log, hunt_rows, portal_config, tasks, users

### mgmtPulse
Who: **mgmt** · line 40052

"today" means the UK trading day everywhere on this strip: orders compare against the UK-midnight instant (date('now') is UTC and disagrees for an hour each summer night), and overdue compares ISO-to-ISO — ship_by holds 'T'-form stamps that SQL's space-form datetime('now') text-compare can never call overdue on the same date.

Tables: ads_today, alert_log, campaign_ads, dup_state, items_api, listing_decisions, orders, traffic_daily

### missingLinkItems
Who: **sync** · line 44039 · takes `hunter_email`, `item_id`, `lister_email`

R8-2 tile 4 + the AS orderLinkSweep's shopping list: items with ORDERS but NO sourcing link, joined to provenance so the task lands on the hunter who hunted it.

Tables: items_api, items_facts, orders, provenance, sourcing

### monthTruth
Who: **sync** · line 44465

Key-gated twin of runJobNow (which is session/mgmt-gated). The build session holds the sync key, not a portal session, so forcing a sync during a night repair had no lever at all.

Tables: orders, sales_daily

### myCheckpointsEngine
Who: **any** · line 45079

————— §5 reporting, served from the engine (3 Sept: "my report is not coming for some staff" — every Shift-1 checkpoint sits inside Google's evening capacity collapse, so the My-reports page and the grid timed out exactly when reports were due). Reads come from the reports_2h + users mirrors; SUBMITTING stays on Apps Script (the sheet is master) and each submission write-throughs its own row.

Tables: alert_log, portal_config, reports_2h, users

### myHuntsEngine
Who: **any** · line 45057 · takes `status`

————— §5 reporting, served from the engine (3 Sept: "my report is not coming for some staff" — every Shift-1 checkpoint sits inside Google's evening capacity collapse, so the My-reports page and the grid timed out exactly when reports were due). Reads come from the reports_2h + users mirrors; SUBMITTING stays on Apps Script (the sheet is master) and each submission write-throughs its own row.

Tables: alert_log, hunt_rows, portal_config

### myListingWorkEngine
Who: **any** (roles named in it: Item Lister, Listing Manager, Management, Ops Head, Team Lead) · line 45300 · takes `include_completed`

————— the listing department, served from the engine (2 Sept: "listing department and all submissions, approvals, drafts doing issues") — reads only; every write stays on Apps Script. Same shapes as Listing.gs/R8.gs, same status walls, same §8.2 whitelist law.

Tables: alert_log, portal_config, tasks

### mySignalsEngine
Who: **any** (roles named in it: CS, Management, Ops Head, Order Processor) · line 47414 · takes `include_acked`, `refresh`

The same three server-side gates as Apps Script's signalsVisible_ (RL-4): account scope, profit clearance, targeted roles (incl. "owning lister" by the card's owner). Same output shape as actionMySignals_, so every screen is unchanged; AS stays the fallback on error.

Tables: ads_daily, alert_log, orders, portal_config, signals, users

### myTasksEngine
Who: **any** · line 44759 · takes `status`

————— 2 Sept, "issues in every department": the heavy per-visit reads move to the engine. Task boards read the FRESH D1 task mirror (every AS task mutation already write-throughs a single row); the hunt queue reads a new hunts mirror. AS stays the master for every WRITE. Shapes mirror the AS actions exactly — the shell's ENGINE_PREFERRED map swaps them in with automatic sheet fallback.

Tables: alert_log, portal_config, tasks

### notifMarkRead
Who: **any** · line 46187 · takes `all`, `id`, `notifId`

Apps Script pushes its own letters in (per-letter dual-push + the 15-min sweep + the one-time backfill). Idempotent by the sheet's own notif id.

Tables: alert_log, notif_live, portal_config

### offersAuto
Who: **sync** · line 52127 · takes `limit`, `op`, `pct`, `value`

23 Dec 2026 (owner): offers to watchers, automated — the job's own door. `status` (default) reads the switch, the percentage, the accounts it covers, the last ten runs, each account's last pass or refusal, the last 24 hours per account and the newest log rows. `run` runs one tick now and answers with the same status. `switch` sets offers_auto on/off and, with `pct`, the percentage. Key-authed like runJobKey: the operator's door, not a page.

Tables: accounts, adtool_jobs, offers_auto_log, portal_config, sync_state

eBay: `/sell/negotiation/v1/find_eligible_items`, `/sell/negotiation/v1/send_offer_to_interested_buyers`

### oosReport
Who: **any** (roles named in it: Advertising Manager, Management, Team Lead) · line 44648 · takes `account`, `item_id`, `note`, `variation`

30 Aug (owner): variation-level out-of-stock is invisible to the API aggregate - the person who FINDS the dead variation (usually the processor buying it) reports it in one click, and Husnain (Team Lead) + Management + Advertising hear at once.

Tables: items_api, users

### orderAddAliLink
Who: **any** (roles named in it: Management, Ops Head, Order Processor, Team Lead) · line 43931 · takes `account`, `ali_link`, `ali_order`, `order_id`

Req 16, the missing-Ali-link capture: the processor pastes the seller link once on the first order and it lands in BOTH truths — D1 and the day tab's own 'New Ali Link' column, through the v19 bridge under the full sheet law (whitelisted column, shadow via pipeline_write_external, old→new logged on the Apps Script side).

Tables: audit, item_links, orders

### orderBackfill
Who: **sync** · line 47092 · takes `account`, `from`, `to`

30 Aug: Sir Hasib's feed connected weeks after the others, so his July/early-August orders were never fetched (the rolling sync only walks 6 days) - his engine month read £5,355 while his book held £11,063. One-shot history walk: a date window, insert-only (existing rows untouched - the live sync owns their status), capped pages per call so one invocation never blows the subrequest budget; call again to continue further back.

Tables: accounts, alert_log, orders, portal_config

eBay: `/sell/fulfillment/v1/order`

### orderFastRecord
Who: **any** (roles named in it: Management, Ops Head, Order Processor, Team Lead) · line 42180 · takes `account`, `ali_express_link`, `ali_order_number`, `cost`, `delivery_status`, `email`, `new_ali_link`, `order_id`, `tab`, `tracking_number`

============ FAST order processing (owner, 10 Sept: "trackings and cost and aliexpress order numbers accepted very fastly … updates the sheet within seconds") ============ One engine write: D1 instantly (the portal's own record + the per-LISTING ali-link memory), then the v19 bridge stamps the day tab inline — typically 2–6 s end to end, never the 25 s lock queue. A bridge miss is marked PENDING and swept every 15 minutes until it lands.

Tables: item_links, order_processing, orders, trackings

### orderFind
Who: **any** · line 38860 · takes `q`

Find one order anywhere in the fleet (req 19 Aug: "there is not option of searching order by order id"). Until now a lookup meant knowing which account and which day tab an order landed on. This searches every order the Engine holds — by order number, buyer username or item number — and answers with the UK day, so the Orders screen can open that exact tab.

Tables: items_api, orders

### orderPlacedSeed
Who: **mgmt** · line 39826

the one-off: buying days before the live stamp, from the nightly copies (Management)

Tables: order_placed, orders

### orderPrefill
Who: **any** · line 42270 · takes `order_ids`

The comeback (owner: "if new aliexpress link added for any listing, it comes back on another order of that specific listing") — batch prefill for the Orders screen.

Tables: item_links, orders

### orderPushTracking
Who: **any** · line 40682

The same push, but reachable by a PERSON (req: "give an option there to paste tracking and than a button there to upload it on ebay by choosing courier"). The automatic bulk path stays behind TRACKING_LIVE; this one is a deliberate per-order press with a courier the operator chose, so it sends for real. Every send is written to `trackings` with eBay's own answer.

Tables: accounts, trackings

eBay: `/sell/fulfillment/v1/order/`, `/ws/api.dll`, `Trading GeteBayDetails`

### orderTruthSweep
Who: **sync** · line 44721

TRUTH v2: per-order truth fetch for the stragglers the window walks miss — old open rows with no payment truth. Five existed on 1 Sept; each gets one getOrder call.

Tables: accounts, alert_log, orders, portal_config

eBay: `/sell/fulfillment/v1/order/`

### ordersBoard
Who: **any** · line 39508 · takes `account`, `bucket`

THE ORDERS BOARD (Hasib's item 2, 19 Aug review): eBay's own status dropdown as a screen — every bucket across ALL dates, counted in SQL, from the same statusRefresh-converged truth. 'Archived' is the honest home for the old orders eBay holds no dispatch record for: they were dispatched and delivered in the real world (Hasib's word) but tracking never reached eBay, so they must never read as LATE NOW. Overdue means: a RECENT order past its live ship-by.

Tables: golive, items_api, items_facts, orders, sourcing, trackings

### ordersLive
Who: **any** · line 43906 · takes `account`

The instant first paint for the Orders screen (§10 step 1: "opens Orders, 240ms"): today's eBay-side order list from D1 while the sheet workspace loads behind it. Order VALUES and the buyer USERNAME are per-order data, so the gate matches the Orders workspace: the order chain + CS reads it, and the buyer name is stripped for anyone outside the PII set (the same rule ordersView_ enforces sheet-side). The memo is keyed by the PII verdict so a stripped copy is never served to someone who may see the name, or the reverse.

Tables: items_api, orders

### ordersProcessing
Who: **any** (roles named in it: Team Lead) · line 39827 · takes `account`, `day`, `order_id`, `placed_at`, `placed_day`

22 Dec 2026 (owner): nothing on this page is hidden from the Team Lead; the buyer's name stays hidden from the role on every other order page

Tables: cases, golive, items_api, items_facts, order_book_rows, order_placed, orders, sourcing, sync_state, trackings

### ordersPulse
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 39691 · takes `from`, `to`

10 Oct (owner): "orders came today, orders processed yet, and orders remaining — updated every minute — I need to know how my staff is working and how much needs dispatching today." One cheap, memoized read the Business overview polls every 60 s. "Processed" is the portal's own long-standing definition (R5, the ordersBoard needs_processing bucket inverted): an AliExpress order number or link is on the order, a tracking number was pushed, or eBay has moved the order past NOT_STARTED. "Dispatched" = eBay itself saw the dispatch. The day is the UK trading day, same as every management strip. The 55 s memo means any number of open tabs cost one query burst a minute.

Tables: orders, trackings

### pageMetrics
Who: **any** (roles named in it: Management, Ops Head) · line 46843 · takes `account`, `from`, `to`

TRUTH v2 §3.5 page API — metrics by ID, one call per page. Phase 1 serves the truth board and shadow chips; pages re-wire to it module by module.

Tables: ads_daily, alert_log, campaign_ads, campaigns, items_api, orders, portal_config, sheet_rows, sync_state, tasks, validation_runs

### pendingApprovalsEngine
Who: **any** (roles named in it: Management, Ops Head) · line 44786

Tables: alert_log, portal_config, tasks

### policyArchive
Who: **any** · line 45012

The Item Policy Violation email archive (owner, 25 Sept) — every item eBay hid or removed, across all accounts, read out of eBay's own notices by policyScan. Titles and policy names only — no money — so every portal role may read it; the card lives on the hunting pages.

Tables: items_api, policy_violations

### policyCheck
Who: **any** · line 45031 · takes `keyword`, `title`

The hunter warning: "if a product hunter is selecting that kind of item with those keywords again then give a warning". Token overlap between what the hunter is typing and the archived titles — two shared meaningful words is the same kind of item; one long specific word counts.

Tables: policy_violations

### pollEngine
Who: **any** · line 46175

————— the bell, served from the engine (2 Sept migration off Google) —————

Tables: alert_log, notif_live, portal_config

### priFromBooks
Who: **sync** · line 44529 · takes `rows`

30 Aug: where billing history has aged out and a day rides an ESTIMATE, the account books hold the REAL recorded N (CPC incl VAT) for that day. This lands book truth into those days only - a day with real billing (pri_est = 0) is never touched - and recomputes actual.

Tables: sales_daily

### priceAck
Who: **any** (roles named in it: Management, Ops Head, Pricing) · line 44410 · takes `alerted_at`, `item_id`, `note`

R8-3d: ACTIVE listings split — CPC-family vs General/Dynamic, by REAL campaign membership.

Tables: price_watch

### priceBoard
Who: **any** (roles named in it: Management, Ops Head, Pricing, Team Lead) · line 44397

R8-7: the price desk — every recorded cost rise with its margin and ack state.

Tables: items_api, price_watch

### priceDecide
Who: **any** · line 44372 · takes `account`, `item_id`, `note`, `price_now`, `price_target`, `segment`, `task_id`, `verdict`

29 Nov (owner): 'done' — the revision was carried out; the row leaves the Revise list until the rules fail the listing again (a new suggestion 5p or more away). The target recorded is the suggestion that was done, which is what the page compares against.

Tables: cost_history, items_api, items_facts, portal_config, price_decisions, price_watch

### priceItemDetail
Who: **any** · line 44218 · takes `account`, `discount`, `end_at`, `item_id`, `name`, `promo_id`, `status`, `type`

Item-ID search on the same desk: the listing's cost (sheet + what was actually paid), its sourcing links, supplier, the calculator breakdown both ways, its cost history, alerts and decisions.

Tables: ads_daily, campaign_ads, campaigns, cost_history, golive, hunt_rows, items_api, items_facts, orders, portal_config, price_decisions, price_watch, promo_members, promotions, provenance, sourcing

### priceRevisionBoard
Who: **any** · line 44058 · takes `account`, `discount`, `end_at`, `name`, `promo_id`, `status`, `type`

31 Oct (Zaid's price-revision brief): the Price revision desk's one read — every ACTIVE listing judged by the calculator (prJudge) twice, neutral and with the last 14 days' ads; the open supplier-cost alerts with their tier and what to do about each; the supplier assessment; the decisions already taken. Money is per unit at the price buyers actually paid in the last 30 days (the list price when nothing sold).

Tables: ads_daily, campaign_ads, campaigns, cost_history, golive, hunt_rows, items_api, items_facts, orders, portal_config, price_decisions, price_watch, promo_members, promotions, provenance, sourcing, sync_state

### priceWatchClear
Who: **sync** · line 47294

30 Aug one-shot: 66 of 67 open alerts were variation ghosts from the old blind detector (one item was alerted six times). Close them with the reason on the row; the corrected detector re-raises anything genuinely above every real variation cost.

Tables: price_watch

### profitBoard
Who: **any** (roles named in it: Pricing) · line 41535 · takes `account`, `discount`, `end_at`, `name`, `promo_id`, `status`, `type`

1 Oct (owner): Product profitability — "the profit of every item working in the system, current profit, is it in a sale event, profit after the sale event, which prices need to be revised … along with the margin show the avg CPC cost per order of the last 7 days, the advertising status and the campaign." Profit = revenue − AliExpress cost − eBay fees − refunds − ads (orders + ads_daily, the itemPnl law). Benchmarks are the price-revision rules.

Tables: ads_daily, adtool_listings, campaign_ads, campaigns, items_api, items_facts, orders, portal_config, price_watch, promo_members, promotions

### promoMembers
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head) · line 41119 · takes `account`, `promo_id`

Review 4b: the listing-to-listing history of one sale event — who is in it and when each was ADDED (history accumulates from 21 Aug).

Tables: items_api, promo_members

### provenanceGet
Who: **sync** · line 44018 · takes `item_id`

Rating lands on the same row at approval time (R8-3g).

Tables: provenance

### provenanceRate
Who: **sync** · line 44026 · takes `item_id`, `rating`

Rating lands on the same row at approval time (R8-3g).

Tables: provenance

### provenanceSet
Who: **sync** · line 43993 · takes `account`, `hunt_id`, `hunter_email`, `item_id`, `listed_at`, `lister_email`

R8-2c: who hunted it, who listed it — written at go-live (AS enterItemId bridges it here), read by every board that names people. Sync-gated: only the backends write history.

Tables: hunt_rows, listing_ladder, provenance, sourcing

### recheckFeed
Who: **any** · line 51571 · takes `china`, `date`, `uk1`, `uk2`, `uk3`

Tables: items_api, orders

### recheckNoteList
Who: **any** (roles named in it: CS, Management, Ops Head, Order Processor, Team Lead) · line 41359 · takes `days_back`

---- the books' refunds (17 Dec 2026) — Apps Script asks, writes, and reports back ----

Tables: portal_config, recheck_notes

### recheckNoteSave
Who: **any** (roles named in it: CS, Management, Ops Head, Order Processor, Team Lead) · line 41345 · takes `account`, `days`, `note`, `order_id`, `ref_date`, `status`

1 Oct (owner): Husnain's entry against a specific delivery check — status + note, per checkpoint day, optionally per account/order. The checkpoint card lists them back.

Tables: portal_config, recheck_notes

### recoveryBoard
Who: **any** (roles named in it: CS, Management, Ops Head, Order Processor, Team Lead) · line 46536

candidates: refunded orders with an AliExpress order id and no tracker yet — money paid out on eBay that can be chased back on AliExpress (operational figures, not book P&L)

Tables: alert_log, items_api, orders, portal_config, recovery_cases

### recoveryUpsert
Who: **any** (roles named in it: CS, Management, Ops Head, Order Processor, Team Lead) · line 46562 · takes `account`, `ali_order`, `amount`, `id`, `item_title`, `note`, `order_id`, `recovered_amount`, `stage`, `status`

TRUTH v2 WO-11 §3: the D1 side of the AliExpress duplicate check — supplier-sheet mirror (items_facts sup links), live/ended listings that went through Go-Live, and processed orders. The hunt-records side answers live from Apps Script; the page merges both.

Tables: alert_log, items_api, orders, portal_config, recovery_cases

### refundLedger
Who: **any** (roles named in it: CS, Management, Ops Head, Order Processor, Team Lead) · line 41448 · takes `account`, `by`, `from`, `to`

17 Dec (owner): the refund history on the main dashboard — "which buyer got a partial refund and how much, which buyer got a full refund and how much" — on the books' own basis: the day the order was placed, the exact money eBay took, cancelled orders left out. AliExpress refunds received sit beside it, account by account. by:'refund' reads the same list by the day eBay paid the refund, for a page that looks at the last few days.

Tables: ali_refunds, cases, cs_auto, items_api, order_book_rows, orders, portal_config

### refundsBoard
Who: **any** (roles named in it: CS, Management, Ops Head, Order Processor, Team Lead) · line 41485 · takes `account`, `from`, `to`

1 Oct (owner): "proper tracking of refunded amount, date to date, account to account … compare it with previous month, history of every refund". Amounts are eBay's own Finances feed (what was really handed back); the date is eBay's transaction date where the sync has seen it, else the order date (marked approximate).

Tables: items_api, orders, portal_config

### reportsGridEngine
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 45118 · takes `date`

Tables: alert_log, portal_config, reports_2h, users

### returnsBridgeSet
Who: **any** (roles named in it: Management) · line 42462 · takes `key`, `url`

12 Dec 2026 (owner): the returns workbooks — set the bridge, run the filing now, see what was filed

Tables: portal_config

### returnsSheetInspect
Who: **any** (roles named in it: CS, Management, Ops Head) · line 42474 · takes `cols`, `limit`, `set`, `sheet`, `sheet_id`, `tab`, `tabs`

'set' (Management only): overwrite named cells of ONE row found by key — a correction of a row the Engine itself wrote

Tables: portal_config

### returnsSheetRun
Who: **any** (roles named in it: CS, Management, Ops Head) · line 42488 · takes `limit`, `wait`

the run reads one eBay order per return and talks to Apps Script, so it outlives the screen's wait: it runs on in the background and returnsSheetStatus carries its report

Tables: cases, items_api, order_book_rows, order_processing, orders, portal_config, returns_sheet_log, tracking_inbox

eBay: `/sell/fulfillment/v1/order/`

### returnsSheetStatus
Who: **any** (roles named in it: CS, Management, Ops Head) · line 42500 · takes `limit`

12 Dec 2026 (owner): the Replacement box on the CS case — info first (what would go), then the row

Tables: cases, portal_config, returns_sheet_log

### revisionBoard
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head) · line 41788

============ THE 7-DAY REVISION BOARD (owner, 14 Oct) ============ "Make the 7-day revision page with proper representation — the item lister will work there and add the status, and management can see the update and the status of the revision; when the lister says it is done, revision done." One row per listing that has reached the 7-day mark, carrying its WHOLE journey rather than one desk's slice of it: the Advertising Manager's decision, the revision task that decision raised, every status the lister has posted against it, and the management decision at the end. The stage is computed here, once, so every reader — lister, manager, owner — is looking at the same word for the same thing. dec

Tables: items_api, ladder_decisions, listing_ladder, listing_research, tasks

### revisionDeskEngine
Who: **any** (roles named in it: Advertising Manager, CS, Listing Manager, Management, Ops Head, Order Processor, Team Lead) · line 38772

Owner (5 Sept): the revision desk, served from the D1 task mirror instead of the slow Apps Script sheet read. Same shape as actionRevisionDesk_ — open queue, recently done, counts.

Tables: tasks

### runJobKey
Who: **sync** · line 47307 · takes `job`

the catch-up half of the roll-up (5 Nov), so a slot that was missed can be made up by hand without waiting an hour, and a once-over of the days the audit found carrying a stale eBay vintage or a stale unpriced-order count, which sits on no cron slot (item 5)

Tables: accounts, ad_report_tasks, ads_daily, ads_today, adtool_ads_daily, adtool_ads_daily_vintage, adtool_ads_intraday, adtool_alerts, adtool_apply_log, adtool_campaign_ad_events, adtool_campaign_archive, adtool_cap_days, adtool_cpc_blacklist, adtool_decisions, adtool_descriptors, adtool_fixture, adtool_forecast, adtool_intraday_latest, adtool_intraday_ticks, adtool_jobs, adtool_kw_steps, adtool_kw_week, adtool_listing_day, adtool_listing_hour, adtool_listing_month, adtool_listing_slot, adtool_listing_today, adtool_listing_video, adtool_listing_week, adtool_listings, adtool_model_scores, adtool_number_register, adtool_orders, adtool_overrides, adtool_peak_items, adtool_peak_rerun, adtool_peak_rerun_sent, adtool_peak_schedule, adtool_peak_stops, adtool_ppc_events

eBay: `/commerce/media/v1_beta/video/`, `/post-order/v2/cancellation/`, `/post-order/v2/cancellation/search`, `/post-order/v2/casemanagement/`, `/post-order/v2/casemanagement/search`, `/post-order/v2/inquiry/`, `/post-order/v2/inquiry/search`, `/post-order/v2/return/`, `/post-order/v2/return/search`, `/sell/analytics/v1/customer_service_metric/`, `/sell/analytics/v1/seller_standards_profile`, `/sell/analytics/v1/traffic_report`, `/sell/compliance/v1/listing_violation`, `/sell/compliance/v1/listing_violation_summary`

### runJobNow
Who: **mgmt** · line 51835 · takes `job`

Ops lever for the build session and the Management ops panel: run any cron job now. mgmt-gated (nothing ever called it with the sync key): these are the same jobs the cron fires on its own, and the '@lock' lease keeps a forced run from racing a real tick.

Tables: accounts, ad_report_tasks, ads_daily, ads_today, adtool_ads_daily, adtool_ads_daily_vintage, adtool_ads_intraday, adtool_alert_rules, adtool_alerts, adtool_analyst_calls, adtool_apply_log, adtool_campaign_ad_events, adtool_campaign_archive, adtool_cap_days, adtool_carry, adtool_cpc_blacklist, adtool_decisions, adtool_descriptors, adtool_fixture, adtool_forecast, adtool_intraday_latest, adtool_intraday_ticks, adtool_jobs, adtool_kw_steps, adtool_kw_week, adtool_listing_day, adtool_listing_hour, adtool_listing_month, adtool_listing_slot, adtool_listing_today, adtool_listing_week, adtool_listings, adtool_model_scores, adtool_narratives, adtool_number_register, adtool_orders, adtool_overrides, adtool_peak_items, adtool_peak_rerun, adtool_peak_rerun_sent

eBay: `/post-order/v2/cancellation/`, `/post-order/v2/cancellation/search`, `/post-order/v2/casemanagement/`, `/post-order/v2/casemanagement/search`, `/post-order/v2/inquiry/`, `/post-order/v2/inquiry/search`, `/post-order/v2/return/`, `/post-order/v2/return/search`, `/sell/analytics/v1/customer_service_metric/`, `/sell/analytics/v1/seller_standards_profile`, `/sell/analytics/v1/traffic_report`, `/sell/compliance/v1/listing_violation`, `/sell/compliance/v1/listing_violation_summary`, `/sell/finances/v1/transaction`

### selfTest
Who: **mgmt** · line 39677

The validation battery, on demand: Management presses the button, every check answers.

Tables: ads_daily, ads_today, items_api, orders, sales_daily, sync_state

### serviceCases
Who: **any** (roles named in it: CS, Management, Ops Head, Team Lead) · line 46093

4 Sept (owner): the case scoreboard behind the service metrics — requests (returns), disputes, item-not-received and item-not-as-described, per account, over four windows. INAD = a RETURN whose reason is a seller-fault (damaged / defective / not-as-described).

Tables: alert_log, cases, portal_config

### sessionCheck
Who: **sync** · line 40145 · takes `session`

For Apps Script: /exec asks the Engine who a session belongs to (sync-key gated), caches the answer five minutes, and applies its own users-table gates as always.

Tables: sessions

### sessionEnd
Who: **any** · line 40134 · takes `session`

For Apps Script: /exec asks the Engine who a session belongs to (sync-key gated), caches the answer five minutes, and applies its own users-table gates as always.

Tables: sessions

### sessionHello
Who: **any** · line 40128

The boot check: proves the stored session still stands and refreshes the role (an access change lands on the very next page load, not in 7 days).

### sessionMint
Who: **any** · line 40107

PORTAL SESSIONS (night list): minted only against a live Google sign-in, held 7 days, shared across tabs via localStorage on the client. Identity rides back so the shell can paint instantly on the next boot without asking anyone anything.

Tables: sessions

### shadowHuntReport
Who: **mgmt** · line 44898 · takes `since`

Tables: hunt_rows, shadow_hunt_submissions

### shadowHuntSubmit
Who: **sync** (roles named in it: Management, Ops Head) · line 44838 · takes `caller`, `columns`, `override_note`, `role`

── Write-path shadow (Phase 1, WO-2/WO-3): hunt submit rehearsed on the engine, per parity/hunt-submit.md. shadowHuntSubmit re-runs the §3 validation + §4 dup-check against the hunt_rows mirror and records the verdict it WOULD produce — no sheet write, no task, no notification, nothing external. shadowHuntReport is the nightly divergence reporter. Both stay inert until AS forwards submits under write_hunt_mode=shadow. Rollback = flip that flag off. ──

Tables: hunt_rows, shadow_hunt_submissions

### sheetItems
Who: **any** (roles named in it: Management, Ops Head) · line 46374 · takes `account`, `from`, `order`, `to`

2 Sept (owner's law): item-by-item P&L straight from the Sales Analysis day rows — the sheet's own columns grouped by Item Title across the chosen range. No calculator, no API.

Tables: alert_log, items_api, orders, portal_config, sheet_rows

### sheetTrackingAdmin
Who: **sync** · line 40734 · takes `key`

The books' key is set once from the Mac with the sync key (a 24+ character secret, kept in portal_config like tracking_fetch_key); the same route reads the ledger for the night watch.

Tables: portal_config, sheet_trackings

### sheetTrackingIntake
Who: **sheet** · line 40723

---- Order books hand in what the processors pasted (owner, 29 Nov 2026) — see SHEET TRACKING HAND-IN. ----

Tables: accounts, orders, sheet_trackings, trackings

eBay: `/sell/fulfillment/v1/order/`, `/ws/api.dll`, `Trading GeteBayDetails`

### sheetTrackingRead
Who: **any** · line 40726

The books' key is set once from the Mac with the sync key (a 24+ character secret, kept in portal_config like tracking_fetch_key); the same route reads the ledger for the night watch.

Tables: portal_config, sheet_trackings

### signalsKick
Who: **mgmt** · line 47544 · takes `alerts`

Owner (8 Sept): read-only workbook inspector for Management. Relays the AS wbInspect job (lists a connected workbook's tabs, or the top/tail of one tab) with the server-side SYNC_KEY, so the owner can see whether a Sales Analysis day tab actually exists — the signals engine can only read tabs the business has built. Strictly read-only: wbInspect never writes.

### sourcingBoard
Who: **any** · line 49146

R5, Hasib: "make a separate dashboard page in sourcing links of the products" — three supplier slots per listing. The Main Sheet's supplier columns arrive via syncFacts; portal edits live in the `sourcing` overrides table so a sheet push can never erase what a processor typed here. Effective link = portal override, else the sheet's.

Tables: golive, hunt_rows, items_api, items_facts, orders, provenance, sourcing

### sourcingImport
Who: **sync** · line 49198 · takes `rows`, `source`

R7 (22 Aug): bulk sourcing loader for Hasib's supplier workbooks — key-gated like every sync feed. Fills or corrects; an empty incoming slot never erases a stored link.

Tables: sourcing

### sourcingSave
Who: **any** (roles named in it: Management, Ops Head, Order Processor, Team Lead) · line 49236 · takes `item_id`, `slot`, `url`

The processor's courier dropdown speaks eBay's own list (A4) — per account, cached weekly.

Tables: audit, items_api, sourcing

### staffDaySave
Who: **any** (roles named in it: Management, Team Lead) · line 45881 · takes `rows`

the day log: one row per person per day, saved in a batch for the day (owner fills the roster in one go)

Tables: alert_log, portal_config, staff_day

### staffDocGet
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 45929 · takes `doc_id`

Tables: alert_log, portal_config, staff_doc

### staffDocUpload
Who: **any** (roles named in it: Management, Team Lead) · line 45907 · takes `data`, `day`, `email`, `kind`, `name`, `note`

Tables: alert_log, portal_config, staff_doc

### staffDossierEngine
Who: **any** (roles named in it: CS, Management, Ops Head, Team Lead) · line 45989 · takes `email`

Tables: alert_log, notif_live, portal_config, staff_reviews, tasks, users

### staffEvalBoard
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 45798 · takes `weeks`

9 Dec 2026 (owner): Staff performance — Zaid's weekly rubric reproduced in the portal with click-box answers, one row per person per ISO week (saving again replaces that week). The old weekly Staff reviews (1-5 stars) fold into the same page; its archive is read back for history. Staff do not see their own evaluation (the same rule the Apps Script rubric kept).

Tables: alert_log, hunt_rows, portal_config, reports_2h, staff_day, staff_doc, staff_eval, staff_note, staff_reviews, tasks, users

### staffEvalSave
Who: **any** (roles named in it: Management, Team Lead) · line 45960 · takes `comments`, `date`, `email`, `s_attend`, `s_attitude`, `s_discipline`, `s_output`, `s_rubric`, `s_work`, `score`, `vals`, `week`

Tables: alert_log, portal_config, staff_eval, users

### staffMirrorNow
Who: **mgmt** · line 47366

22 Dec 2026 (owner: "instant access, no one-hour wait, they are sitting at the desk"): a staff change is written to the USERS sheet, but sign-in reads the users mirror, which only the hourly push refreshed. The staff page calls this after every saved change. It runs that ONE fixed job and takes no input, so a caller can only make the mirror equal the sheet, never choose what is in it.

### staffNoteSave
Who: **any** (roles named in it: Management, Team Lead) · line 45942 · takes `day`, `doc_id`, `email`, `kind`, `text`

Tables: alert_log, portal_config, staff_note

### staffReportsDay
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 45257 · takes `date`

Owner (6 Sept): "a separate page of staff report submission — 2-hour to 2-hour of each staff, yesterday, with custom date; also show them their archive." Reads reports_2h straight from D1 (same store the checkpoint line writes), so it is always current and never touches the sheet. staffReportsDay = every scheduled person's checkpoints for one day, with the actual work summary, counts and on-time flag per 2-hour slot. Management / Ops Head / Team Lead only.

Tables: alert_log, portal_config, reports_2h, users

### submitReportEngine
Who: **any** · line 45195 · takes `checkpoint`, `counts`, `value_addition`, `work_summary`

§5 report submission, ON THE ENGINE (5 Sept, owner: "report submission not working for whole staff — make it a fast submission that works perfectly, and accurate"). Submitting used to be Apps-Script-only: under the sheet's peak overload the browser timed out at 25s and told the person "nothing was saved" even when the sheet HAD saved it, and either way the checkpoint line (which reads D1) did not reflect it for up to 15 minutes. This writes the row to D1 straight away — so the shift line updates instantly and the submit never hangs on the sheet — and the REPORTS_2H sheet (the human record) is filled from D1 by the reportsRelayToSheet cron. One row per person·date·checkpoint (deterministic id

Tables: alert_log, err_log, portal_config, reports_2h, users

### supplierAltPick
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 50594 · takes `item_id`, `pid`, `slot`

Management / Team Lead / Admin picks an alternative as link 1, 2 or 3: the slot takes the new address, the reader reads it next run

Tables: supplier_alts, supplier_events, supplier_links

### supplierDesk
Who: **any** · line 44337

---- Supplier Sourcing desk (27 Nov, owner): one item ID → its three suppliers, what each costs today, which one every past order was actually bought from and at what cost, the cost moves, and each variation's own cost and verdict. Without an item ID it is the board: live listings with no supplier anywhere, today's 30p+ moves, and the accounts whose order book feeds no costs. The auto-reprice is SHADOW here: every variation shows the price that would restore its target and nothing is sent to eBay; a listing inside a running sale event is marked locked, because eBay refuses a price revision on it until a person takes it out of the event in Seller Hub.

Tables: cost_history, golive, hunt_rows, item_links, items_api, items_facts, orders, price_watch, provenance, sourcing

### supplierDeskKey
Who: **sync** (roles named in it: Management) · line 44345

the same read behind the sync key, for checks from the Mac — the key already reads every table

Tables: cost_history, golive, hunt_rows, item_links, items_api, items_facts, orders, price_watch, provenance, sourcing

### supplierEyesQueue
Who: **any** · line 50492 · takes `hours`, `limit`

the browser extension's eyes: which links to open, and what it saw

Tables: supplier_items, supplier_links

### supplierEyesReport
Who: **any** · line 50506 · takes `reads`

---- 17 Dec (owner: "a smooth, headache-free mechanism, no extension to reload"): the office-PC reader ---- A scheduled task on the office PC drives its own Chrome (signed in to AliExpress once) and is the card's eyes: it asks for the links due a read, files each reading as it goes, and hunts alternative suppliers for listings whose supplier is gone. Key-gated (auth 'splkey'); the key is set once by Management (supplierReaderKeySet).

Tables: supplier_events, supplier_items, supplier_links

### supplierLinkCheck
Who: **any** (roles named in it: Management, Team Lead) · line 50465 · takes `collect`, `eyesRequeue`, `item_id`, `peek`, `requeue`, `slot`, `url`, `watch`

by hand: read one link now (Management), or run a watch tick now

Tables: golive, hunt_rows, item_links, items_api, items_facts, orders, provenance, sourcing, supplier_events, supplier_items, supplier_links, sync_state, users

### supplierProblems
Who: **any** · line 50452 · takes `_fresh`

---- 17 Dec (owner, fifth word): Supplier problems on the tracking page ----

Tables: golive, hunt_rows, item_links, items_api, items_facts, orders, portal_config, provenance, sourcing, supplier_alts, supplier_events, supplier_items, supplier_links, supplier_reader_runs, sync_state

### supplierReaderAlts
Who: **splkey** (roles named in it: Management) · line 50563 · takes `cands`, `item_id`, `searched`

an empty hunt still leaves a mark, so the same listing is not hunted again for 3 days

Tables: supplier_alts, supplier_items, supplier_links, users

### supplierReaderKeySet
Who: **mgmt** · line 50516 · takes `key`

---- 17 Dec (owner: "a smooth, headache-free mechanism, no extension to reload"): the office-PC reader ---- A scheduled task on the office PC drives its own Chrome (signed in to AliExpress once) and is the card's eyes: it asks for the links due a read, files each reading as it goes, and hunts alternative suppliers for listings whose supplier is gone. Key-gated (auth 'splkey'); the key is set once by Management (supplierReaderKeySet).

Tables: audit, portal_config

### supplierReaderQueue
Who: **splkey** · line 50524 · takes `alt_items`, `hours`, `item_id`, `limit`, `run`

never read first (best sellers first), then gone / no-UK links every 2 hours (that is where a BACK is seen), then everything else once a day

Tables: supplier_alts, supplier_items, supplier_links, supplier_reader_runs

### supplierReaderReport
Who: **splkey** (roles named in it: Management) · line 50547 · takes `reads`, `run`

Tables: supplier_events, supplier_items, supplier_links, supplier_reader_runs, users

### syncAccounts
Who: **sync** · line 38837 · takes `accounts`

NEVER switch off an account that holds a working eBay token (25 Aug): Apps Script pushes a HARDCODED list of API accounts, and Sir Hasib was not on it — so every hourly sync silently set api_enabled = 0 and every sync skipped him (151 listings and 278 orders went missing for a day). A stored refresh token is the truth about whether an account can talk to eBay; a stale list is not allowed to override it.

Tables: accounts

### syncAliOrders
Who: **sync** · line 47572 · takes `rows`

24 Dec 2026: only an order whose number or link really differs is written. `written` keeps its meaning — how many of the rows sent met an order the Engine holds — so a link for an order eBay has not imported still shows as a gap.

Tables: orders

### syncConfig
Who: **sync** · line 45713 · takes `rows`

3 Sept — the two dropdowns loaded on almost every page (account picker, assign-to picker) were the last high-traffic Apps Script READS; at PKT peak they took 30+ seconds and hung every page that opened one. Served from D1 now (accounts + users are already mirrored).

Tables: alert_log, portal_config

### syncCosts
Who: **sync** · line 40519 · takes `account`, `costs`, `tab`

Order COST — the number that made every profit figure in the portal a fiction (19 Aug). eBay knows what an order sold for and what it charged in fees; it has no idea what we paid AliExpress for the goods. That number lives only where the processor typed it: the 'Cost' column of the order_processing day tab. Until this action existed, all 16,259 orders carried cost = 0, so 'profit' meant revenue minus eBay fees and overstated every day, every account and every item. Apps Script walks the day tabs on a cursor and posts them here.

Tables: orders, sync_state

### syncFacts
Who: **sync** (roles named in it: Management, Pricing) · line 40555 · takes `items`

The Main Sheet's supplier and category columns ride in here too (19 Aug). Their headers are taken from the live sheet verbatim — 'Suuplier 2' really is spelled with two u's, and matching it exactly is the only reason supplier 2 arrives at all. The writes are batched: 150 items used to mean 150 sequential D1 round trips, which is most of why a facts push took minutes.

Tables: cost_history, items_api, items_facts, orders, portal_config, price_watch, users

### syncHunts
Who: **sync** · line 44813 · takes `rows`

── Write-path shadow (Phase 1, WO-2/WO-3): hunt submit rehearsed on the engine, per parity/hunt-submit.md. shadowHuntSubmit re-runs the §3 validation + §4 dup-check against the hunt_rows mirror and records the verdict it WOULD produce — no sheet write, no task, no notification, nothing external. shadowHuntReport is the nightly divergence reporter. Both stay inert until AS forwards submits under write_hunt_mode=shadow. Rollback = flip that flag off. ──

Tables: alert_log, hunt_rows, portal_config

### syncInbox
Who: **sync** · line 46340 · takes `messages`

the one-time (re-runnable) migration: Apps Script pushes MESSAGES rows; msg_id upsert keeps read/hidden state fresh, and the touched threads get their heads rebuilt.

Tables: alert_log, inbox_messages, inbox_threads, portal_config

### syncNotifs
Who: **sync** · line 46205 · takes `rows`

Apps Script pushes its own letters in (per-letter dual-push + the 15-min sweep + the one-time backfill). Idempotent by the sheet's own notif id.

Tables: alert_log, notif_live, portal_config

### syncOrderSheetRows
Who: **sync** · line 50293 · takes `account`, `day`, `rows`, `tab`, `workbook_id`

24 Dec 2026: the tab used to be deleted and written back whole on every push, 480,000 + 118,000 rows written a day for tabs that had mostly not changed. Now the push is compared with what is held: changed rows are written, rows the tab no longer has are deleted, and an unchanged tab only moves the stamp on one row, so "books read at" stays true.

Tables: cs_auto, order_book_rows

### syncPerfSnapshot
Who: **sync** · line 46038 · takes `columns`, `computed_at`, `day`, `sortable`, `week`

Tables: alert_log, perf_snapshot, portal_config

### syncReports
Who: **sync** · line 45161 · takes `rows`

§5 report submission, ON THE ENGINE (5 Sept, owner: "report submission not working for whole staff — make it a fast submission that works perfectly, and accurate"). Submitting used to be Apps-Script-only: under the sheet's peak overload the browser timed out at 25s and told the person "nothing was saved" even when the sheet HAD saved it, and either way the checkpoint line (which reads D1) did not reflect it for up to 15 minutes. This writes the row to D1 straight away — so the shift line updates instantly and the submit never hangs on the sheet — and the REPORTS_2H sheet (the human record) is filled from D1 by the reportsRelayToSheet cron. One row per person·date·checkpoint (deterministic id

Tables: alert_log, portal_config, reports_2h

### syncSheetRows
Who: **sync** · line 46804 · takes `account`, `day_pk`, `headers`, `last_row`, `rows`, `tab`, `workbook_id`

TRUTH v2 §3.3 sync-sheets: Apps Script reads the money day tabs (it holds the Google credentials) and hands the rows here; D1 is what pages and the verifier read.

Tables: alert_log, portal_config, sheet_rows, sheet_tabs

### syncSignals
Who: **sync** · line 47381 · takes `full`, `keys`, `pin_days`, `rows`

12 Sept (owner: "make these things fast"): the signals feed, served from D1. Apps Script pushes every registered signal in the pin window (signalsPushEngine_) after each compute and each acknowledgement; this is the mirror. `full` (last slice) retires rows outside `keys`.

Tables: alert_log, portal_config, signals

### syncStaffReviews
Who: **sync** · line 46047 · takes `rows`

D1-primary hunt-submit SHADOW — scan + report (owner spec 4 Sept). Read-only shadow.

Tables: alert_log, portal_config, staff_reviews

### syncTasks
Who: **sync** · line 38673 · takes `full`, `stamp`, `tasks`

---------------- SPEED Phase 2: the task mirror ---------------- Every task screen used to re-read the Google Sheet on each click — 4.2s a page, and the department boards are people's landing pages. Apps Script now pushes TASKS here and the boards read D1 instead (~50ms). The SHEET stays the master: this table is a mirror, and a row that vanishes from the sheet is swept out by the `stale` pass below.

Tables: notif_live, sync_state, tasks

### syncUsers
Who: **sync** · line 38820 · takes `users`

Tables: users

### tasksMirrorPurge
Who: **any** (roles named in it: Management, Ops Head) · line 41733 · takes `task_ids`

Mirror hygiene (10 Sept): the owner's "delete everything pending before Sep 3" turned out to be GHOSTS — rows long gone from the TASKS sheet that the mirror never dropped (the reconcile upserts, it does not delete). This removes named rows from the mirror only; the sheet is untouched because the sheet never had them.

Tables: tasks

### teamPerformanceEngine
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 45768 · takes `period`

strip earnings/pay-type metrics for anyone who is not Management/Ops Head (Team Lead)

Tables: alert_log, perf_snapshot, portal_config

### toolStateLoad
Who: **any** · line 44556 · takes `tool`

30 Aug (owner): "html tools demand backups - he adds a new case and it doesn't get updated." The docked tools run in an opaque-origin sandbox where localStorage THROWS - every case died with the frame. The dock now shims localStorage and rides it here: state lives per (tool, person) in D1, seeds the frame on open, saves on every write.

Tables: tool_state

### toolStateSave
Who: **any** · line 44569 · takes `entries`, `tool`

30 Aug (owner): "show in listings main dashboard how many dummy listings got live - for General, Dynamic and CPC, with different time windows." The go-live desk's own records joined with each item's campaign family.

Tables: tool_state

### trackingBoard
Who: **any** · line 50990 · takes `_fresh`, `account`, `box`, `day`, `from`, `lean`, `to`, `window`

7 Dec (owner: "pressing a day is slow"): a board older than 2 minutes used to be rebuilt in front of the person (10-24 s). Now one up to 10 minutes old answers at once and is rebuilt behind the answer, so the next press is current.

Tables: items_api, order_book_rows, orders, portal_config, track_notify, track_trace, track_trace_runs, trackings

### trackingFetchSet
Who: **mgmt** · line 40744 · takes `key`, `live`

Active Listings dashboard read (§5 second-module 2/3): API truth + sheet facts joined at the edge, stripped per §6 before it leaves. Sir Hasib rows arrive via the sheets bridge into items_facts with source='SHEET' (G-2 chip).

Tables: alert_log, portal_config

### trackingInboxRead
Who: **any** · line 40704 · takes `status`

---- Order books hand in what the processors pasted (owner, 29 Nov 2026) — see SHEET TRACKING HAND-IN. ----

Tables: alert_log, portal_config, sync_state, tracking_inbox, tracking_pulls

### trackingIntake
Who: **tracking** · line 40694

match (and in live mode push) after answering, inside this invocation; the quarter-hour job sweeps whatever this budget leaves

Tables: accounts, alert_log, orders, portal_config, tracking_inbox, tracking_pulls, trackings

eBay: `/sell/fulfillment/v1/order/`, `/ws/api.dll`, `Trading GeteBayDetails`

### trackingListingSpeed
Who: **any** · line 50348 · takes `_fresh`, `account`, `days`

17 Dec (owner): "which listings reach the buyer fastest — best: at least 90% delivered by day 8 and every one by day 10; second best: at least 90% by day 10. Every account or one, and press a listing for its own delivered-by-day curve and how long each leg takes". Day 1 = the order day (UK). Only order days whose day 10 is over count, so a listing is judged on finished orders; cancelled orders are left out; an order with a tracking number that was never delivered by day 10 counts against the listing.

Tables: items_api, listing_speed_snap, orders, track_trace, trackings

### trackingNotifySend
Who: **any** · line 51194 · takes `again`, `opt`, `order_ids`, `picks`, `scan`, `send`

two kinds of send: one of the owner's three saved options for every ticked order (opt 1-3), or (9 Dec, scan: 1) each order its own pick of the four replies built from its latest scan — stored as opt 11-14

Tables: accounts, audit, cs_shadow_cases, items_api, msg_held, orders, portal_config, tk_reply_tpl, track_notify, track_trace

eBay: `/ws/api.dll`

### trackingNotifyTemplates
Who: **any** · line 51093 · takes `save`, `templates`

7 Dec (owner): the buyer messages of the eBay Live Tracking page. Three options the owner writes and keeps here (portal_config.tk_notify_templates); on any list of parcels a person ticks orders, picks an option (Option 1 is the default) and presses Send: the engine sends that text to each ticked order's buyer as an eBay member message about the item. Placeholders: {name} buyer's first name · {order} · {item} · {tracking} · {courier}. Who may send: the people who may answer buyers on the eBay Customer Service page; who may change the options: Management.

Tables: audit, portal_config, track_notify

### trackingOrder
Who: **any** · line 51338 · takes `order_id`, `tracking`

one order's full scan list, for the row a person opens

Tables: track_trace

### trackingProbe
Who: **mgmt** · line 51326 · takes `nums`, `timeout_ms`

a timed read of the global tracking for a few numbers, to see whether and how fast it answers from the engine's own network (Management)

### trackingPullList
Who: **tracking** · line 40691

---- Tracking Fetch Agent (fleet 07): the extension's two calls behind their own key, a read for the people who own the queue, and the owner's switch. Logic lives in the TRACKFETCH block.

Tables: alert_log, orders, portal_config, tracking_inbox, tracking_pulls, trackings

### trackingReplyOptions
Who: **any** · line 51115 · takes `addr`, `order_ids`

9 Dec (owner): under each row, the four replies built from that parcel's latest scan, and the buyer's postcode for the couriers whose tracking page asks for it (Evri, Yodel) — read once from eBay's order (Fulfillment, not the Trading pool)

Tables: accounts, items_api, orders, tk_order_addr, tk_reply_tpl, track_trace

eBay: `/sell/fulfillment/v1/order/`

### trackingReplyTplSave
Who: **any** · line 51152 · takes `all`, `blank`, `kind`, `n`, `name`, `order_id`, `reset`, `text`

9 Dec (owner): Edit + Save on each reply option. The text as edited for one buyer is kept for its scan kind with that buyer's values turned back into {tokens}; reset: 1 brings back the standard text. Management only, like the saved options.

Tables: audit, items_api, orders, tk_reply_tpl, track_trace

### trackingTraceRun
Who: **mgmt** · line 51355 · takes `background`, `before`, `budget_ms`, `enrol_only`, `fix_tz`, `force`, `max`, `no_enrol`, `offset`

run the read by hand (Management): one tick of up to `max` numbers, so a backlog can be drained without waiting for the quarter-hour slot

Tables: order_book_rows, portal_config, sync_state, track_trace, track_trace_runs, trackings

### trafficBoard
Who: **any** (roles named in it: Advertising Manager, Management, Ops Head, Team Lead) · line 39360 · takes `account`, `from`, `hour_date`, `range`, `to`

THE TRAFFIC BOARD (Hasib item 11): eBay's own Traffic Report — impressions, views, CTR, conversion — per account per day, with the 7/30-day listing drilldown.

Tables: accounts, adtool_orders, items_api, portal_config, traffic_clock_baseline, traffic_daily, traffic_hour, traffic_listing, traffic_quota

### truthBackfill
Who: **mgmt** · line 47040 · takes `from`, `to`

A metric that starts being emitted today leaves every earlier day unverified for good: tier3's window is the last six closed days and it never comes back. That is how the VAT re-check added on 18 Sept left 4-11 Sept verified for profit and blank for VAT, on a VAT-registered business — and the 14-day prune then deletes the STALE rows, so the hole erases its own evidence. This re-runs the same day-check over an explicit window. Read-only against the books: it recomputes from the sheet_rows mirror and writes nothing but the truth ledger. Capped at 7 days a call so one invocation cannot blow the subrequest budget; call again with an earlier window to keep going.

Tables: accounts, alert_log, orders, portal_config, sheet_rows, validation_runs

### truthBoard
Who: **any** (roles named in it: Management, Ops Head) · line 47069

TRUTH v2 §6.5 — the verifier's page.

Tables: alert_log, portal_config, sheet_rows, sync_state, validation_runs

### vatBoard
Who: **mgmt** · line 47156 · takes `month`

30 Aug (owner): "VAT I need to pay on everything ... for that specific account". The calculator's own HMRC line, per account, from the same day rows every other screen uses: VAT = 20% x (sold - eBay fees ex VAT - AliExpress - CPC ex VAT). Fees ex VAT come from (sold - OE)/1.2 because OE already carries the fee stack incl VAT.

Tables: sales_daily

### whoami
Who: **any** · line 38644

### zeroSaleDecide
Who: **any** (roles named in it: Management, Ops Head, Team Lead) · line 40283 · takes `assignee`, `item_id`, `note`, `verdict`

The decide lever: END lands with the Team Lead, REVISE with the chosen listing manager, KEEP closes the row quietly. Only Management/Ops Head decide.

Tables: listing_decisions, portal_config, users

### zeroSaleList
Who: **any** (roles named in it: Item Lister, Listing Manager, Management, Ops Head, Team Lead) · line 40228 · takes `hunter_email`, `item_id`, `lister_email`

Hasib item 12, the read side: the queue of week-old zero-sale listings. Management and the Team Lead see everything; a listing manager sees only revise jobs assigned to them.

Tables: campaign_ads, campaigns, items_api, listing_decisions, orders, portal_config, provenance, users


# Part E — The Google side (Apps Script)

## Triggers written in code
- `booksRefundTick` every 5 Minutes
- `pushSheetRowsHot` every 15 Minutes
- `pushOrderBooksMirror` every 15 Minutes

## Script Properties it uses (names only)
`ADD_MGMT_EMAIL_22OCT`, `ALERTS_SWEEP_CURSOR`, `ALI_FAST_FP`, `ALI_SWEEP_FP`, `ALI_SWEEP_LAST`, `ANTHROPIC_API_KEY`, `BACKUP_LAST`, `BACKUP_SS_MONEY`, `BOOKS_RF_ALI`, `BOOKS_RF_BACKUP`, `BOOKS_RF_BUSY`, `BOOKS_RF_SEEN`, `BOOKS_RF_TRIGGER`, `DASH_SWEEP_AT`, `DASH_SWEEP_CURSOR`, `DISPATCH_SWEEP_CURSOR`, `DISPATCH_SWEEP_DUE`, `ENGINE_SYNC_KEY`, `FACTS_CURSOR`, `FREE_HAMZA_18OCT`, `HUNTER_PORTAL_M98MFOUR_V2`, `HUNT_BACKUP_FULL_AT`, `HUNT_BACKUP_SS_ID`, `HUNT_BACKUP_TOUCH_SEEN`, `HUNT_DB_TOUCH`, `METRICS_SNAPSHOT`, `METRICS_WATCH_DAY`, `NOTIF_PUSH_ROW`, `NW_BOOT_LOCK`, `ORDERBOOK_MIRROR_AT`, `ORDERBOOK_MIRROR_DEEP_AT`, `ORDERBOOK_MIRROR_ROT`, `PORTAL_STATS_DAY`, `PRODUCT_HISTORY_M98MFOUR`, `PURGE_AUTOREV_YR_17NOV`, `REBUILD_PENDING_SEND_TAB_22OCT`, `REVQ_DAY`, `REVQ_SAT_DAY`, `SHEETMIRROR_BOOK_FP`, `SHEETMIRROR_COLD`, `SHEETMIRROR_HOT_AT`, `SIG_FP`, `SIG_FP_AT`, `SIG_FP_MAP`, `SIG_LAST_SKIP`, `SIG_LAST_SUMMARY`, `STAFF_REASSIGN_7NOV`, `TASKS_SWEEP_CURSOR`

## The Portal DB spreadsheet — every tab and its header row
- **USERS**: `email` · `name` · `role` · `shift` · `accounts_access` · `status` · `joined_at` · `approved_by` · `deactivated_at` · `notes` · `modules` · `tools`
- **TASKS**: `task_id` · `type` · `account` · `item_id` · `title` · `details` · `comments` · `assigned_by` · `assigned_to` · `priority` · `deadline_pkt` · `status` · `created_at` · `updated_at` · `submitted_at` · `submission_note` · `approved_by` · `decided_at` · `time_taken_min`
- **REPORTS_2H**: `report_id` · `email` · `role` · `shift` · `date` · `checkpoint` · `work_summary` · `count_1` · `count_2` · `count_3` · `count_4` · `submitted_at` · `flag`
- **HUNTING_DB**: `hunt_id` · `hunter_email` · `ts` · `Selected By` · `Approval Status` · `Comments` · `Date Added` · `Account Selected` · `Listing Status` · `Seasonal` · `Main Keyword Terapeak link` · `Image Link of avg sold price` · `Image Link of Zik analytics` · `Terapeak overview` · `Temu Link` · `Product Link 1 Main supplier` · `Product Link 2` · `Product Link 3` · `Ebay Link` · `Title` · `Image Link` · `IMAGE` · `DESCRIPTION` · `Category` · `Source Price` · `E-Bey Caluclator + £4` · `CPC Selling Chance` · `Sell Through` · `Competitors` · `TOP THREE SALES` · `Total Competitors on main keyword` · `Price Range ANALYSIS` · `Sold Unit ANALYSIS` · `Our Profit` · `ROI` · `Comment` · `Comments given by` · `High Price Link` · `Prime Competitor Selling Price` · `Competitor High Selling Price` · `Campaign category` · `Terapeak Second Page`
- **POTENTIAL_CPC**: `row_id` · `account` · `status` · `submitted_by` · `reviewed_by` · `ts` · `listing_item_id` · `item_link` · `date_listing_started` · `reason_for_selection` · `comments` · `our_price` · `avg_sold_price` · `last30_link` · `last90_link` · `main_competitor`
- **NOTIFICATIONS**: `notif_id` · `to` · `from` · `type` · `message` · `ref` · `created_at` · `read_at`
- **NOTICES**: `notice_id` · `audience` · `title` · `body` · `sent_by` · `created_at` · `ack_log`
- **SOPS**: `sop_id` · `dept` · `order` · `title` · `content` · `updated_by` · `updated_at`
- **STAFF_REVIEWS**: `review_id` · `comment` · `left_by` · `date`
- **STAFF_EVAL**: `eval_id` · `date` · `staff_name` · `punctuality` · `late_reason` · `breaks` · `absence` · `tasks_sheet` · `task_turnaround_time` · `work_pressure_handling` · `verbal_non_verbal` · `willing_to_learn` · `reaction_to_criticism` · `office_ethics` · `desk_cleaning` · `mobile_usage_during_work` · `helping_teammates` · `idea_generation` · `comments` · `filled_by`
- **CAMPAIGN_LOG**: `ts` · `account` · `item_id` · `old` · `new` · `changed_by` · `notified_to`
- **DASH_CACHE**: `metric` · `account` · `period` · `value` · `computed_at`
- **AGENT_QUEUE**: `job_id` · `kind` · `payload` · `status` · `created_at` · `started_at` · `done_at` · `result_ref` · `error`
- **ACTIVITY_LOG**: `ts` · `actor` · `action` · `target` · `old_value` · `new_value` · `detail`
- **CONNECTIONS**: `row_id` · `scope` · `account_name` · `sheet_kind` · `spreadsheet_id` · `status` · `notes`
- **SCHEDULES**: `email` · `effective_from` · `shift_label` · `work_start` · `work_end` · `break_start` · `break_end` · `working_days` · `assigned_by` · `assigned_at`
- **MESSAGES**: `msg_id` · `thread_id` · `from` · `to` · `body` · `sent_at` · `read_at` · `hidden`
- **RULES**: `rule_id` · `department` · `type` · `rule_text` · `added_by` · `added_at` · `status` · `ack_log`
- **INSTRUCTIONS**: `instr_id` · `instruction_text` · `department` · `date` · `given_by` · `active` · `ack_log`
- **SIGNALS**: `date` · `account` · `item_id` · `type` · `value` · `baseline` · `targeted_roles` · `acknowledged_by`
- **ATTENDANCE**: `email` · `date` · `clock_in` · `clock_out` · `working_hours` · `late_flag` · `early_flag`
- **IDEAS**: `idea_id` · `by` · `department` · `idea_text` · `submitted_at` · `status` · `management_notes`
- **DAILY_AGENDA**: `date` · `audience` · `day_targets` · `shoutouts` · `notes` · `set_by` · `set_at`
- **MEETINGS**: `meeting_id` · `title` · `datetime_pkt` · `duration` · `audience` · `location_link` · `created_by` · `reminder_offsets` · `rsvp_log`
- **CONFIG**: `key` · `value` · `updated_by` · `updated_at`

## CONFIG defaults
- `checkpoints_shift1` = `18:30,23:15`
- `checkpoints_shift2` = `01:00,06:00`
- `shift1_hours` = `14:15-23:15`
- `shift2_hours` = `21:00-06:00`
- `late_threshold_min` = `20`
- `hide_order_earning_from_processors` = `false`
- `oauth_client_id` = ``
- `ai_model` = `claude-sonnet-5`
- `ai_max_tokens` = `4096`
- `email_digest` = `false`
- `submission_escalation_hours` = `12`
- `go_live_approver` = `[e-mail]`
- `go_live_publishers` = `[e-mail],[e-mail],[e-mail],[e-mail],[e-mail],[e-mail]`
- `paused_accounts` = ``
- `pipeline_write_external` = `false`
- `adv_primary_email` = `[e-mail]`
- `adv_primary_from` = `2026-10-16`
- `adv_interim_email` = `[e-mail]`
- `adv_campaign_email` = `[e-mail]`
- `adv_loss_email` = `[e-mail]`
- `refund_handler_email` = `[e-mail]`
- `replacement_handler_email` = `[e-mail]`

## Modules
### Advertising.gs (1043 lines)
Phase 5 — ADVERTISING (Zain). PPC decisions per account (§8.5), the campaign columns of the Central Main Sheet (§8.7) with the two-way notification of §14, the "Wrong Advertising" ALARM feed, and the read-only "Instructions Given By The Management" feed. REALITY WINS over §8.5 in four places, so everything here is header-addressed through SheetBridge and nothing assumes a column letter: · 'Azhar Bhai' carries Campaign in B BEFORE Item ID in C; the other five tabs are B=Item ID, C=Campaign. The layout is read off the header row, never assumed. · A1 is literally blank on AMNA Baji, Sir Hasib, Hafiza Baaji and ABRT, yet the titles still occupy column A — SheetBridge hands those cells back under the positional key 'col:A', which is readable only: the portal will not write a column the tab does not head (no column is ever created, so on those four tabs a title simply reports as skippedMissing). · The G header is 'Past behaviour(7 days)' on Saif/AMNA/Hafiza and plain 'Past behaviour' on Azhar/Sir Hasib/ABRT. Both spellings are whitelisted; the write uses the tab's own. · Campaign names in the live PPC tabs are FREE TEXT ('scalling campaign', 'sand paper campaign', 'priority-21/07/2026,19:50', '90 day contributor'). The 7-tier SOP vocabulary lives only in the rules workbook, so the tiers are offered as SUGGESTIONS and an existing campaign name is never rewritten — the portal only …

### Agenda.gs (513 lines)
§20.1 Daily Agenda — targets, shoutouts, celebrations (the §25.7 enjoyment layer). Composed by Management / Ops Head / Team Lead for an audience (ALL / department / person); staff see today's agenda at the top of their portal with live progress on numeric targets and yesterday's targets marked hit/missed. Progress is computed from the CALLER'S OWN counters only — §25.7 forbids public leaderboards, so nothing here ranks or compares people. §8.0b: a task feeds a target counter only once it is APPROVED, never when merely submitted.

### Alerts.gs (1263 lines)
Phase 6 — §13.2 the Management Alerts Centre and the per-account KPI feed, §13.3 the operations counters. Everything here reads each account's Daily Account Report workbook through SheetBridge, by header name, one pass per tab per request. REALITY WINS over §13.2 in five places, and the code follows reality: · `_LEDGER` is a HIDDEN tab with 73 columns, not the ~44 the spec claims. Every metric §13.2 names is there (orders, sale_amount, ad_spend, ad_per_order, tacos, aov, ctr, cvr, refund_rate, listings_active/new/deleted, listing_violation, promo_share) — but "impressions" is TWO columns, impressions_30d and impressions_day, so both are carried and neither is guessed at. Columns are addressed by header name; the count is never assumed. · The alerts tab is `_ALERTS` with NINE columns — §13.2's seven plus last_seen and resolved_at. resolved_at is populated on some rows that are still ACTIVE (ads:tacos is one), so `status` is the only thing that decides whether an alert is open. · Both `_ALERTS` and its human mirror `🔔 Notifications` exist (mirror headers on ROW 5, and repeated again at row 56 above the RESOLVED section — SheetBridge finds the header row, and the repeat and the section banners are filtered out here). · SheetBridge refuses to write any tab whose name starts with '_' (sync-owned), so the portal CANNOT write `_ALERTS` — and should not: the agent rebuilds it every …

### Attendance.gs (763 lines)
§28 — office attendance (the two taps), the working hours that ride on the Daily Productivity Report, and the Management side of the Ideas box. The rota is the only authority on shift times: schedules, PKT dates and the working-day test come from Schedules.gs and Reports.gs, never from a second copy here — attendance that disagreed with the checkpoint grid would be arguing with the same people it judges. REALITY (local/REALITY-MAP.md): attendance exists in no workbook — office hours are recorded nowhere today, so there is no live column vocabulary to honour and DB_TABS.ATTENDANCE is the whole contract. Its seven columns leave no room for a report reference, so §28.2's "working hours auto-attached" is a join on email+date at read time (getWorkingHoursFor_) and never a new column on REPORTS_2H. REALITY on the evaluation loop (§28.1 → §12.2): Zaid's live PERF tabs record Punctuality as free text ('8.00 am', 'GOOD', 'SOMEWHAT') and the two tabs that actually carry data have no Absence column at all. Hours therefore feed the rubric as CONTEXT a human reads while grading, which is exactly what §28.1 asks for; this module never writes a score.

### AuditAgent.gs (210 lines)
Phase 8 — the AI Monthly Audit Agent (§22) and the AGENT_QUEUE consumer. Division of labour, per §22.6: Apps Script does ALL arithmetic deterministically (Brain v17, sums, reconciliations) — the model interprets, cross-checks and writes prose. AI output never causes a write, send or purchase (RL-7): reports are DRAFTS stored to Drive for humans. Runs the moment the Anthropic account has credits; until then every attempt fails loudly with "credit balance too low", notifies Management once, and the queue row stays 'pending'.

### Auth.gs (255 lines)
Phase 2 — auth, registration/approval, home-screen reads, and the profit-stripping middleware (RL-4). Registration writes a pending USERS row; Management approves. Profit / PII / Learnings are removed from payloads server-side for restricted roles.

### BooksRefunds.gs (629 lines)
==================================================================================== 17 Dec 2026 (owner) — THE BOOKS' REFUNDS. The morning rebuild writes every Sales Analysis book with Returns = 0.00, so profit reads too high. This job puts the truth back, and puts it back again after every rebuild: · Returns (U): the exact money eBay took (Finances), on the day the ORDER was placed. Never a cancellation. · a sale cancelled after its day was closed leaves Sold, fees and AliExpress cost. · AliExpress refunds (the team's "M98M Aliexpress Refunds Sheet") are added to that eBay order's own day. · Monthly Sheet, the Dashboard and the saved Overall Reports follow the day tabs. The Engine decides (booksRefundFeed); this file only writes, checks what it wrote, and reports (booksRefundPut). Modes live in the Engine: off · backup (copies only) · dry (reads and reports, writes nothing) · test (writes into a copy made for the purpose, never the portal) · apply. Trigger: booksRefundTick, every 5 minutes from HEAD; each book is looked at about once an hour.

### Brain.gs (652 lines)
Phase 4 — the Order Earning Calculator, "Brain v17" (§4.2). §4.2 verbatim: `(FVF% × SoldFor + tiered per-order fee + 0.35% regulatory) × 1.2 VAT`; FVF map + per-order tiers read from each Central Sheet's `⚙ Config` tab. Read config from sheet; never hardcode. The constants below are DOCUMENTED FALLBACKS used only when that tab cannot be reached — every result then carries configMissing:true so no caller mistakes a fallback for a reading. Router.gs merges feature modules by name; `ACTIONS_BRAIN` must be added to its groups list before calcProjectedProfit/anchorTest are reachable (RL-1 rejects unknown actions).

### Config.gs (149 lines)
M98M Portal — constants & schemas. The Sheet Contract: business sheets are read/written ONLY via header-addressed columns and per-workflow whitelists; these tabs below are the portal's OWN database spreadsheet ("M98M Portal DB"), created by setupDatabase().

### CpcResearch.gs (823 lines)
Phase 4 — CPC RESEARCH WORKSPACE (§8.3) and the KEYWORD APPROVAL LOOP (§8, §8.0b, §14). cpc_research task → the lister fills Hamza's research columns → SUBMIT (never self-complete) → Zain (Advertising Manager) or Management approve the keywords/working, or RETURN with a mandatory comment that reaches the lister attached to the notification (§14). SCHEMA IS REALITY, NOT §8.3. The live "Hamza CPC research" sheet (REALITY-MAP key_data `cpc_headers_row1_exact`) carries 23 columns A–W. Spec drift, reality wins: there is NO 'Sold Total 30d' column, there is ONE 'Main Image Link ' rather than 1–4, and there is no 'User-manual Image'; 'Total Sold History 1d/7d' is two columns; R is 'New title Search Results' not 'Final title Search Results'; 'Duplicat Image' and 'Recomendation' are the sheet's own spellings; C is literally 'Dates To \nRevisit\n72/Hrs'. Headers are addressed through SheetBridge's fold, so the older per-account tab that still carries 'Main Image Link 1–4' simply reports the absent headers as skippedMissing — the portal never adds, renames or reorders a column (the Sheet Contract).

### CustomerService.gs (1167 lines)
Phase 5 — CUSTOMER SERVICE (Husnain). The 19-column Returns/Refunds case (§8.6), the Returns & INAD feed (§10.3) read and annotated, and the CS live-data upkeep on the account's Central Main Sheet (§8.7) with the §14 cross-notification. Every touch of a live workbook goes through SheetBridge, header-addressed, inside a per-workflow whitelist. §4.2 / §8.6: this module carries buyer addresses AND order-earning figures, so CS, Management and the Ops Head are the ONLY roles that reach any action in it. Every other role is refused and the attempt lands in ACTIVITY_LOG — the refusal is the audit trail, not a UI detail. REALITY WINS over the spec on nearly every label here: · §8.6 prints 'CASE ID · Who's Card · eBay Order Number …'. The live tab is 'HUSNIAN - Return Refunds ' (double space, trailing space) inside the account's CENTRAL workbook, its headers are ALL-CAPS, and the third one is spelled 'E-BEY ORDER NUMBER'. 'E-BEY ORDER NUMBER' and 'eBay Order Number' do NOT normalize to the same string, so every field carries both spellings and the tab's own header wins. Output keys are the LIVE spellings — the CS screen matches on them, and inventing 'eBay Order Number' would blank half the form. · That tab is EMPTY (0 rows) on the one workbook that has it, so the portal sets the row conventions: CASE ID is assigned here, never typed, and the money columns are written as numbers …

### Dashboard.gs (1117 lines)
Phase 6 — §13.1 the business dashboard money and §13.4 its 15-minute cache. The primary record is each Sales Analysis workbook's `Monthly Sheet` — one row per trading day, keyed off the daily tabs' GRAND TOTAL rows. The workbook's own `📊 Dashboard` / `<Month> Overall Report` tiles are hardcoded values with no formulas behind them, and on the live Saif Bhai file they DISAGREE with the Monthly Sheet they claim to summarise: 31 July Actual Profit 79.33 on the report against 66.09 on the Monthly Sheet (which is exactly the 1383.12 vs 1369.88 month gap), Ads 181.37 vs 181.36, and a July AliExpress tile of 5531.51 against a Monthly column sum of 5548.07. So every figure here is COMPUTED from the Monthly Sheet rows, the workbook's own tile is read alongside it, and when the two differ by more than £5 or 1% BOTH are returned with a discrepancy note. Management sees that the sheet contradicts itself instead of a number that is wrong either way. Performance (§13.4): the 15-minute trigger runs buildDashboardCache(), which makes ONE pass per account — Monthly Sheet read once, tile block read once per month tab — and writes DASH_CACHE in a single setValues. Every viewer then reads DASH_CACHE only; no viewer ever opens a workbook.

### Embeds.gs (401 lines)
Phase 5 · §17 step 11, §15 — SECURE DELIVERY OF THE FOUR EMBEDDED TOOLS (RL-8). THE DESIGN. The four tools carry M98M's customer-service playbooks, appeal scripts and listing templates — business content, so RL-2 keeps them out of the public repo and off GitHub Pages. They live as private HTML files in Hasib's own Drive and are registered in the Portal DB CONNECTIONS tab as scope 'global' with sheet_kind 'tool_listing', 'tool_defense', 'tool_reply', 'tool_recovery'. In those rows the `spreadsheet_id` column holds a Drive FILE id, NOT a spreadsheet id — the column is reused because CONNECTIONS is the portal's own registry and its structure is fixed by §7. Consequently these four kinds are deliberately absent from GLOBAL_KINDS, so bridgeResolveSheetId_ refuses them and no SheetBridge call can ever try to open a tool as a workbook. The rows are read here directly from the Portal DB — the portal's own database, never a business sheet — which is why nothing in this file goes through SheetBridge. The §6 registry import cannot collide with them either: importRegistry only upserts the keys it derives from the registry tabs, and 'tool_*' is not among them. RL-8. The HTML is served only by actionToolHtml_, only to a token-verified, approved user whose role is on that tool's list. Because the file never reaches the public site, there is no direct URL to lock — the tool cannot be reached …

### Engine.gs (910 lines)
Phase B — the Apps Script side of the Engine (contract §1). The Engine's users/accounts truth is pushed FROM here (the Portal DB stays the master), so the edge is at most one push behind. The shared secret lives in Script Properties (ENGINE_SYNC_KEY) and the Engine URL in CONFIG engine_url — nothing secret ever reaches the public frontend.

### HuntBackup.gs (361 lines)
HuntBackup.gs — the product-hunting backup workbook (Hasib, 26 Aug: "make a separate google sheet of product hunting data — pending for approval, approved, not approved — as a backup ... as soon as Irfan or anyone else enters the product"). HUNTING_DB is the only copy of every hunt the portal has ever taken. Lose that tab, or lose the Portal DB between nightly backups, and the hunters' work goes with it. This module keeps a second, human-readable copy in a workbook of its own, split into the three trays the team already thinks in: waiting for a decision, approved, not approved. Two roads reach it, on purpose: · huntBackupUpsert_ — the hot path. submitHunt / decideHunt / reviseHunt each push their own row the moment they finish, so a product shows up in the backup as fast as it shows up in the queue. One row touched, three short column reads, nothing else. · huntBackupSync — the reconciler. Rides runLossEscalationSweep (every 5 minutes; triggers run HEAD, so it works with no deploy), fingerprints HUNTING_DB, and only when something actually moved does it rewrite the three tabs. This is what heals a missed hot write, an Approval Status edited straight in the sheet, or a row somebody dragged. REVISION REQUIRED lives in the pending tray rather than a fourth one: it is a hunt still waiting on a decision, and the Approval Status column right beside it says which kind of waiting. The …

### Hunting.gs (2298 lines)
Phase 4 — HUNTING: submission, the hunter's calculator, and the management approval gate (§8.1 · §8 pipeline · §4.2 · §14 · §26.1). A hunter submits the 33-column form; Management or the Ops Head approve it with an account, a lister, an advertising type and a PKT deadline, and that decision creates the listing_new task carrying ONLY the §8.2 limited 21 columns. REALITY WINS over §8.1 on the Approval Status vocabulary. The live dropdown holds SEVEN values, six of them misspelled or trailing-spaced: 'LISITING APPROVED', 'APRROVED', 'NOT APRROVED', 'Selected', 'Not Selected ', 'Already Tested ', 'Already on Account '. The portal READS all seven tolerantly (trimmed, case-folded, whitespace-collapsed) and WRITES only the canonical 'APPROVED' / 'NOT APPROVED' of §8.1. The raw cell text always travels back as approval_status_raw, so a folded value ('Already Tested ') never loses its real meaning. Our Profit and ROI carry NO formula in the live sheet — every value there is typed by hand — so the portal computes both through Brain.gs and writes numbers. The orphan 34th header 'Campaign category' at BE1 belongs to no data row and is neither read nor written.

### Integrity.gs (180 lines)
Phase 7 — the integrity layer (§16). The portal's own database now holds things that exist NOWHERE else: who made each wrong order (the live Wrong Order tabs have no "Processed By" column at all), every task and approval, the 2-hourly reports, direct messages, and the hunting pipeline. Losing it would lose real work, so a backup is not paperwork — it is the difference between a bad afternoon and a lost month. Deliberately NOT using ScriptApp to create its own trigger: that demands an OAuth scope which forces a re-consent and blocks every other function until it is granted. The nightly trigger is added once from the Apps Script Triggers screen (see docs/HASIB-STEPS.md).

### Listing.gs (1531 lines)
Phase 4 — LISTING. The lister's LIMITED workspace (§8.2), the eBay Item ID gate (§8), the binding two-stage timing chain (§8.0), the revision loop (§8.4) — all behind the universal approval gate (§8.0b) with the §14 notifications. REALITY WINS over the spec on every header spelled here: the lister view is the live 'UMAR- Selected Listing' tab (21 cols A–U, 'E-Bey Caluclator + £4', trailing spaces and embedded newlines intact) and the revision sheet is the live 'HAMZA UMAR - Listing Revision' tab, whose 'Requested by' column is really headed 'Zain Bhai' and whose 'Item ID' column is really '<ACCOUNT> item id'. Both are resolved against the sheet, never assumed. §4.2/RL-4: no profit, ROI or analysis value is computed, read or emitted anywhere in this file — that is why Brain.gs is never called here. The 21-column payload is BUILT from a fixed whitelist, so a profit column cannot arrive and then be filtered out.

### Meetings.gs (456 lines)
§20.2 — MEETINGS: scheduling, the top-bar ⏰ alarm banner, one-tap RSVP, the creator's live attendance grid, and post-meeting attendance marking that feeds §12.2 Punctuality. Every write lands in ACTIVITY_LOG old→new (RL-6) and notifies per §14.

### Messaging.gs (391 lines)
§24 Direct Messages + §14 in-portal bell / unread counts. thread_id is the two participants' normalized emails, sorted and joined — so a message in either direction lands in exactly one thread. PRIVACY ([OPEN-10] default, confirmed in §24): a DM is readable ONLY by its two participants. No role — including Management and super admins — gets a reading UI here; every attempt to open someone else's thread is refused and logged. (§24 states the honest technical limit: the Portal DB spreadsheet's owner can always open the raw sheet; the portal enforces the rule.) §16 / RL-6: nothing is ever deleted. MESSAGES.hidden is the tombstone.

### NightBackup.gs (468 lines)
NightBackup.gs — R5 (21 Aug): Hasib's off-site insurance + the Ali order-number sweep. "at any day portal dies , we need backup data" — so every night this file PULLS the Engine's tables (backupDump, key-authed, credential-free whitelist) and writes them into four Google backup spreadsheets in the owner's Drive. Pull, not push: each page is its own Engine invocation, so the Worker's subrequest budget is never in the picture, and these functions run on HEAD — no /exec redeploy is ever needed to change what gets backed up. The hourly aliSweep reads the day tabs' processor columns (the AliExpress 'Order Number' and 'New Ali Link') and pours them into the Engine, which is what lets the portal answer "which orders are still not processed" from its own tables. NO TRIGGERS OF THEIR OWN — this project deliberately never calls ScriptApp (the scriptapp scope forces a re-consent that blocks every function). Both jobs RIDE the two triggers that already exist, the same way alertsRefresh and dispatchOverdueSweep do: · aliSweep rides runMissedCheckpointSweep (hourly, Setup.gs) · nightBackupPull rides nightlyBackup (nightly, Integrity.gs) First-run bootstrap: until the backup files exist (no BACKUP_SS_MONEY property), the hourly sweep runs the backup once itself, so night one has an off-site copy without waiting a day.

### Orders.gs (1057 lines)
Phase 5 — ORDER PROCESSING (§10). The processor's daily orders workspace (§10.1), the two writes that workspace exists for (purchase + tracking), the dispatch dashboard (§10.2), the Returns & INAD feed (§10.3) and the REPLACEMENT tab (§10.4). Every touch of a live workbook goes through SheetBridge, header-addressed, inside the §10.1 write whitelist. REALITY WINS over the spec more here than anywhere else in the portal: · §10.1 writes 'Order number (eBay)' and 'Order Number (AliExpress)'. The live tabs carry 'Order number' (col B) and 'Order Number' (col M) — the same letters in a different case, no qualifiers, and they normalize to the SAME string. They are told apart by exact header spelling first and by column order second (the earlier one is eBay's); a case-blind match resolves to both, and the bridge refuses it rather than guess. · The 7-column Post-to block floats across 14 different positions and is absent from 7 tabs where 'Full Address' (E) holds literal pasted text — so no column is ever addressed by letter, and a missing Post-to field is simply absent from the payload. · REPLACEMENT has no 'New Ali Link' column, so everything from I shifts one left. A 'New Ali Link' write there comes back in skippedMissing — the column is never created. · Daily tabs keep a TOTALS row at row 2 (P2 literally reads 'Delivery Status'); it carries no eBay order number and is excluded from …

### Performance.gs (1244 lines)
Phase 6 — §12 STAFF PERFORMANCE, both layers. §12.1 automatic: per person daily/weekly with increasing/decreasing trend arrows — tasks completed vs deadline · avg time-taken · 2-hourly report compliance % · role counters. Staff see ONLY their own numbers; Management, Ops Head and Team Lead see everyone. §12.2 manual: Zaid's monthly rubric, the 18 columns exactly, Management + Team Lead only. REALITY (REALITY-MAP.md) vs §12.2: that exact 18-column order exists ONLY on the JULY and SAMPLE ONLY tabs of the live Zaid workbook, and both are header-only. The two tabs that hold data — APRIL (17 cols, no Absence, Verbal & Non Verbal at F and Idea Generation at G) and MAY (17 cols, col A renamed WEEK, col E renamed 'Breaks extra') — do not match the schema. So the portal BUILDS the 18-column version as the go-forward template, READS the older shapes tolerantly by header, and never writes into them: a whitelisted header a month tab does not carry comes back in skippedMissing and is reported, never created (the Sheet Contract). Nothing counts until APPROVED (§8.0b): every task counter reads `Completed`, which only actionApproveTask_ can set — a submitted task is reported separately as awaiting approval so a low number is explained rather than mysterious. This phase reads more data than any other, so the shape is: ONE pass per source into a per-person accumulator, the result parked in …

### PotentialCpc.gs (747 lines)
§9 POTENTIAL CPC LISTINGS — the Advertising Manager nominates items already live on an account, Management approves. Submitted → Approved | Rejected (+mandatory comment → Zain). On approve the [OPEN-5] DEFAULT routing fires: a cpc_research task (§8.3) for a chosen Item Lister; once that task is APPROVED (§8.0b — approval is the only path to Completed) Zain switches the campaign to CPC, which lands in CAMPAIGN_LOG with cross-notifications both ways (§14). Nothing reaches the live Potential CPC workbook before Management approves.

### R8.gs (1009 lines)
R8.gs — Department dashboards · hunting desk · listing desk · link requests · reject-back · staff reviews · management pending (25 Aug, Hasib's R8 batch — docs/R8-DESIGN.md). One module, registered as ACTIONS_R8 in Router.gs. Uses only proven helpers.

### Recheck.gs (920 lines)
Phase 5 — ORDER RECHECKING (§11.1/§11.2) + WRONG ORDERS (§11.3). Four stage tabs in the live "Order Rechecking " workbook (global kind `order_recheck`) and the daily/monthly tabs of "Wrong Order Sheets" (global kind `wrong_orders`). Every read and every write goes through SheetBridge: header-addressed, whitelisted, locked, shadow-gated. THE DATE-OFFSET DISAGREEMENT (REALITY WINS, and it is stated, never hidden). §11.1 describes the four checkpoints as: CHINA = orders from 4 days before · UK First = 2 days before · UK Second = 1 day before (+ a 3-days-after-delivery follow-up) · UK 3rd = 3 days after delivery. The live 2026 workbook's own arithmetic between its two date columns is different: col A ('Current Date') minus col B is +4 on CHINA, +6 on UK First Check (whose header still reads '2 DAYS BEFORE ORDER WITH COURIERS'), +7 on UK Second Check (header '1 DAYS BEFORE'), +11 on UK Second's col C ('3 Days after Delivery') and +11 on UK 3rd Check. Headers describe the checkpoint's meaning; the numbers in the cells describe what was actually typed. Neither is silently chosen. The portal computes reference dates from four CONFIG keys (`recheck_offset_china`, `recheck_offset_uk1`, `recheck_offset_uk2`, `recheck_offset_uk3`) seeded with the SPEC's business meaning 4 / 2 / 1 / 3 — Management corrects them in CONFIG without a code change — while RECHECK_SHEET_OFFSETS below records the …

### Refunds.gs (209 lines)
REFUNDS (1 Oct, owner). "Make a refund apply page where Customer Service agents add order details, the comments and the reason to refund; it goes to management, and if management approves the refund, the portal automatically sends that task to Wahab to process the refund." Same shape as the Replacement orders desk: the request lives in the portal's own REFUNDS tab (the archive), Management approves or rejects, approval raises a refund_process task for the handler named in CONFIG (refund_handler_email), and the handler records the eBay refund here — which completes the task. Amounts that eBay actually paid back are read separately from the engine's Finances feed (refundsBoard); this desk is the request-and-approval trail.

### Registry.gs (1616 lines)
§6 — CONNECTIONS import from Hasib's "Central Sheets" registry spreadsheet. Reality (verified 8 Aug 2026): 5 of 6 tabs are `Name | Sheet Link` (with trailing spaces in headers); "Staff Sheets" is a staff→email registry, NOT links — skipped here. Missing links (Sir Hasib order/sales/report, Azhar Bhai order-processing) surface as "not connected yet" — never errors.

### Replacements.gs (361 lines)
Phase R9 — REPLACEMENT ORDERS (26 Aug, owner). "A dashboard for CS, Team Lead, Management and the Order Processor to create a replacement order, with preset reasons plus a custom option that REQUIRES an explanation; a 'create a replacement for this order' button on today's order rows; and the replacement written into that day's order sheet, clearly headed as a Replacement Order." Where the row lands: TODAY's day tab in the account's live order book, appended through the SheetBridge (header-addressed, whitelisted, lock-protected, formula-refusing, shadow-gated by the same flag as every other business write). The row carries the ORIGINAL eBay order number — so the processor's workspace shows it like any order to purchase — and the Item title cell opens with the words REPLACEMENT ORDER plus the reason, which is the "clear heading". If the day tab does not exist yet, the book's own standing REPLACEMENT tab (§10.4) is used instead; if neither is reachable, the request is still recorded portal-side with the reason, never lost. Every request also lands in the portal's own REPLACEMENTS tab — the desk's archive — and letters Management plus the account's Order Processors.

### Reports.gs (458 lines)
§5 — 4-hourly reporting (2-hourly until 25 Sept; the tab keeps its REPORTS_2H name). Checkpoints come from the assigned schedule (Schedules.gs); a report >late_threshold_min past its checkpoint is `late`; a checkpoint with no report by the time the NEXT checkpoint arrives is `missed` (§5, notified per §14). The final checkpoint of a shift is the Daily Productivity Report and requires "Value addition today" (§28.2).

### RevisionAuto.gs (233 lines)
R10 — LISTING REVISIONS THAT RAISE THEMSELVES (28 Aug, owner). "No listing revision creation tab which is connected with automated feature for listings to qualify for sales." The decision screens showed 7-day-no-sale items but every revision still waited on a human click. This is the automation: a nightly qualifier reads the live listings through the engine mirror and turns every listing that QUALIFIES into a listing_revision task on its own — plus the desk action behind the new Revision desk tab (the auto-queue, the counts, the raise form's data). QUALIFY (v1): status ACTIVE · live ≥ 7 days · sold_30d = 0 · never sold (sold_qty = 0) · not revised in the last 14 days. Oldest listings first, capped per night so the listers get a steady stream, not a flood. One revision per item: an item with ANY open listing_revision, or an auto-raised one inside 30 days, is skipped. Assigned to the Listing Manager (who routes), 72-hour deadline, reason written into the task so nobody asks why.

### Router.gs (405 lines)
RL-1 deny-by-default action router. Identity comes ONLY from a Google ID token verified server-side on every request (signature via Google tokeninfo, audience, expiry). Any email/role posted by the client is ignored. Unknown action → rejected. Errors to the browser are generic (RL-9); details go to ACTIVITY_LOG. Access levels: 'public' (no token) | 'token' (valid Google identity, any portal status) | 'any' (approved user) | 'super' (super admin).

### RulesAck.gs (530 lines)
§26 — the living company law: RULES (Do / Don't / Criteria), INSTRUCTIONS and SOPS. Every publish is delivered to its department the moment it lands (§26.2b) — stamped with date, time and who issued it — and badges New until the one-tap "Understood" (§26.3). Nothing is deleted: retiring is a tombstone and retired rules stay in history (RL-6).

### Schedules.gs (456 lines)
§5 — SHIFTS & 2-HOURLY REPORTING: the rota (SCHEDULES tab) and checkpoint derivation. Schedules are set by Management (and Ops Head); at registration a staff member only *requests* a shift (§5), so no handler here lets anyone write their own timetable. Other modules call getScheduleForUser_ / getCheckpointsForUser_ / deriveCheckpoints_.

### Seed.gs (485 lines)
GENERATED from the real M98M workbooks (8 Aug 2026) — verbatim seed data. Do not hand-edit; regenerate.

### Setup.gs (451 lines)
Phase 1 — setupDatabase(): builds the M98M Portal DB spreadsheet (every §7 tab), seeds USERS from the real staff list, CONFIG defaults, and RULES/SOPS from SEED (verbatim from the Do's & Don'ts workbook + Organizational Structure doc). Idempotent: safe to run again — creates only what's missing, never duplicates seeds.

### SheetBridge.gs (607 lines)
Phase 4 — THE SHEET CONTRACT. The only door between the portal and Hasib's live business workbooks. Every column is addressed BY HEADER NAME, never by letter or index: the real headers carry trailing spaces, embedded newlines and typos ('Perfomance', 'Costumer', 'E-Bey Caluclator + £4', 'Suuplier 2'), the daily-tab Post-to block floats across 14 different column positions and is absent on 7 tabs, REPLACEMENT drops 'New Ali Link' so everything from I shifts left, and PPC's 'Azhar Bhai' tab swaps Item ID and Campaign. Structure is never changed: no column or tab is created, renamed, reordered or deleted; a whitelisted header the sheet does not have is skipped and reported, never added. Missing connection or missing tab degrades to { ok:false, reason:'not connected yet' } (§6).

### Signals.gs (1779 lines)
Phase 6 — §27 SIGNALS. Problems come to people, not people to problems: one daily engine computes item-level signals per account and pins them to the top of the right people's home screens, unmissable until acknowledged. REALITY WINS over §27 in four load-bearing places: · The Sales Analysis daily tabs carry NO item number. 'Item Title' (col A) is the only identifier on all 24 live tabs, so the eBay number and the image are resolved from the account's Central Main Sheet by title; when that lookup fails the title itself becomes the signal's identity, because a signal with no identity re-raises on every single run. · Ad waste is not itemised per day anywhere in the business. Each daily tab books it as a hardcoded constant inside its GRAND TOTAL formula ('=SUM(L2:L22)+33.22', documented by a cell comment) and only the month-end Overall Report lists the listings behind it. §27's "top Ad Waste contributor" is therefore served by the half of the rule that IS measurable per item per day: ad fees >= earning. · Item-level ad spend is the tab's own two 'incl VAT' fee columns added together, unmodified. The Dashboard tile computes All Ads as Priority + 1.2 x General while the per-row chain subtracts only 20% of the general fee; both cannot be right and the question is still open (IMPROVEMENTS §3), so neither correction is applied to a number Hasib's team reads daily. · Returns & INAD …

### StaffAdmin.gs (1171 lines)
Phase 6 — §4.1b staff lifecycle and §3 accounts admin: the screens Management uses to run the team. Add a person straight in as approved, edit them, Remove (= deactivate) them, hand their open work to someone else in one call, and keep the eBay accounts + their four sheet links (§6) as data rows rather than code. RL-5 needs nothing extra here. The router reads the USERS row fresh on every request (Router.gs loadUser_), so writing status=disabled below already blocks a live session on its very next request. Do not add a second invalidation mechanism — a second one can only disagree with the first, and the first is the one the whole portal already trusts. Deactivation also removes the person from the rota, the assignment pickers and the checkpoint grids without any code here: every one of those screens selects on status === 'approved' (Auth.gs assignableStaff, Schedules.gs rotaGrid, Reports.gs grids, and the queues in Orders, CS, Advertising, Hunting, PotentialCpc, CpcResearch, Recheck, RulesAck, Meetings).

### Tasks.gs (903 lines)
Phase 4 — TASKS (§7) and the UNIVERSAL APPROVAL GATE (§8.0b). Pending → Working → `Submitted — awaiting approval` → Approve (Completed) | Return (Working + mandatory comment). actionApproveTask_ is the ONLY path to Completed — nothing counts toward targets, performance (§12.1) or shoutouts before an approval lands.


## Its 176 actions
- **accountKpis** (any, Alerts.gs) One account's cards and sparklines. Repeat viewers inside five minutes are served from the request cache; the fleet view (no account) is served from DASH_CACHE and never recomputes per viewer (§13.4).
- **accountList** (any, Router.gs) 
- **accountReportRows** (any, Dashboard.gs) The Daily Account Report workbook as its own screen feed — raw rows, headers verbatim, newest first. The Alerts centre keeps the alarm workflow; this is the READING desk.
- **accountsAdmin** (any, StaffAdmin.gs) §3 + §6 — the accounts screen and the connection-health checklist in one read.
- **acknowledgeAllSignals** (any, Signals.gs) Owner (5 Sept): clear the whole board in one press. With 100+ pinned signals, one-at-a-time acknowledging never seems to move — the 60-card window just refills. This acknowledges EVERY signal currently visible to the viewer (never anyone else's) in a single column write.
- **acknowledgeInstruction** (any, RulesAck.gs) §26.4 — instructions badge New until acknowledged too; INSTRUCTIONS carries its own ack_log.
- **acknowledgeRule** (any, RulesAck.gs) §26.3 one-tap "Understood". Idempotent — a second tap returns the first acknowledgment.
- **acknowledgeSignal** (any, Signals.gs) §27: a signal stays pinned until acknowledged, and acknowledgements are logged. Per person, not per signal — Management clearing a card must not blind Zain or the CS desk to the same problem. Nothing is ever removed: the row stays and the trail grows.
- **addInstruction** (any, RulesAck.gs) 
- **addRule** (any, RulesAck.gs) 
- **addStaff** (any, StaffAdmin.gs) Management creates the user directly as approved — no waiting for a self-registration that may never come. The registration + approval queue (Auth.gs) stays as the second path in.
- **agendaHistory** (any, Agenda.gs) ---------- management ----------
- **alertsCentre** (any, Alerts.gs) §13.2 — ACTIVE alerts across every connected account, most severe first and newest within that, each carrying its account and everything resolveAlert needs for one click.
- **anchorTest** (any, Brain.gs) 
- **approveKeywords** (any, CpcResearch.gs) ---------- §8 keyword / working approval ----------
- **approveTask** (any, Tasks.gs) The only path to Completed anywhere in the portal (§8.0b).
- **approveUser** (any, Router.gs) 
- **approvedArchive** (any, Hunting.gs) 
- **assignableStaff** (any, Router.gs) 
- **attendanceGrid** (any, Attendance.gs) The attendance grid that sits beside the checkpoint grid: one row per approved person for the chosen date, each carrying that day's Daily Productivity Report with the hours attached (§28.2) and a rolling window of context for the evaluation (§12.2). Every tab is read once.
- **auditReports** (any, AuditAgent.gs) 
- **batch** (token, Router.gs) 
- **calcProjectedProfit** (any, Brain.gs) §4.2 allowed exception: a Product Hunter sees the projected profit of the item THEY are hunting. Computed only from the numbers in this payload plus the account's fee rates — never from live account data — so the result is deliberately NOT passed through stripForRole_: stripping it would delete the one profit figure the hunter is entitled to.
- **clockIn** (any, Attendance.gs) "Start office working". Works with no rota assigned — §5 leaves schedules to Management, and until one exists there is nothing to be late against, so the tap must not wait for it.
- **clockOut** (any, Attendance.gs) "Conclude working". The open row is searched over the shift date AND the one before it, so an overnight worker tapping after work_end still closes the shift they actually worked.
- **competitorList** (any, CpcResearch.gs) mode 'read' (default) or 'save'. Saving writes ONLY the uniquely-named columns; the repeated date/price/history headers are returned as `blocked` with the reason, never guessed.
- **congratulate** (any, Agenda.gs) §20.1 one-click "🎉 congratulate" from any completed task or hit target. Positive-only (§25.7): there is no negative counterpart to this action and every shoutout carries its sender's name.
- **connectionHealth** (any, Router.gs) 
- **cpcWorkspace** (any, CpcResearch.gs) ---------- §8.3 workspace ----------
- **createCase** (any, CustomerService.gs) ---------- §8.6 create ----------
- **createMeeting** (any, Meetings.gs) 
- **createRevision** (any, Listing.gs) Creation form = {Employee name, Item ID, Changes required, Comments}. Creator rights are §4.3's, shared with Tasks.gs so there is one gate: Management (Zaid included), Ops Head, Team Lead and the Advertising Manager (Zain).
- **createTask** (any, Tasks.gs) ---------- create (§4.3 / §4.4) ----------
- **csCases** (any, CustomerService.gs) ---------- §8.6 list / filter ----------
- **csLiveData** (any, CustomerService.gs) No item id (or nothing to change) reads the account's live listings — the figures a case is costed against. An item id with a cost or a campaign writes: the cost through this module's one-column whitelist, the campaign through Advertising.gs so §14 and CAMPAIGN_LOG stay in one place.
- **dashboard** (any, Dashboard.gs) 
- **deactivateStaff** (any, StaffAdmin.gs) The button says Remove; nothing is deleted (§16.2). Sign-in is blocked from the next request (RL-5, enforced by the router's fresh USERS read — see the file header).
- **decideHunt** (any, Hunting.gs) §4.3: approving hunted products and assigning them is Management (and the Ops Head, §4.4). Team Lead sees the queue and decides nothing. APPROVE needs an account, a lister, an advertising type and a PKT deadline; REJECT needs a comment.
- **decidePotentialCpc** (any, PotentialCpc.gs) ---------- decide (§9, Management) ----------
- **decisionAct** (any, R8.gs) ---------- 7-day decision → tasks (R8-3c, task half; the record half is engine zeroSaleDecide) ----------
- **deptPending** (any, R8.gs) 
- **dispatchDashboard** (any, Orders.gs) 
- **engineCentralFill** (public, Engine.gs) 
- **engineNotify** (public, Engine.gs) Engine → bell bridge. The Worker raises edge events (campaign changes today, more later) through the same notification pipeline as everything else. Key-gated; 'management' and 'advertising' fan out by module so the Access desk controls who hears what.
- **engineRunJob** (public, Engine.gs) 
- **engineSheetWrite** (public, Engine.gs) 
- **enterItemId** (any, Listing.gs) One atomic call: the listing task goes to `Submitted — awaiting approval` (§8.0b — it never self-completes), and the three downstream jobs of §8 are created. Re-entering the same Item ID re-submits nothing and duplicates nothing (RL-6): each downstream task's existence is keyed on (type, item_id) in TASKS, so a retry after a timeout only fills in what a half-finished first attempt left missing.
- **evaluations** (any, Performance.gs) Read: Management + Team Lead (§4.3 / §4.4 — not Ops Head). Portal rows plus the live workbook's history, which is where the only real data is: APRIL and MAY hold every filled row in the file and neither matches the 18-column schema, so they are read by header and reported with the shape they actually have.
- **flagMissedNow** (super, Reports.gs) 
- **getPublicConfig** (public, Router.gs) 
- **goLiveDelete** (any, R8.gs) 22 Oct (owner): "in go-live desk add option for deleting the draft — in some cases an item can receive VeRO, I delete the draft so it will not get live." A publisher kills a draft before it is published: the listing_new task row is removed, so the item never gets an Item ID and never goes live; the lister is told; the hunt it came from is stamped so it is not re-sent; and the engine task mirror is reconciled so the d
- **goLiveDrafts** (any, Listing.gs) ---------- the lister's workspace (§8.2) ----------
- **goLiveReturn** (any, R8.gs) ---------- go-live desk: send a draft back to the lister (R8-3e) ----------
- **hideMessage** (any, Messaging.gs) RL-6 / §24: no deletes. One tombstone column, so hiding is author-only — a recipient may not erase a message from the sender's own thread, and the row itself stays forever.
- **huntAliCheck** (any, Hunting.gs) WO-11 §2-3: many links at once, each normalised to an ali_item_id and looked up across every hunt record (all statuses, all links). stats:true instead scans the whole DB and reports how many stored links parse — the backfill report.
- **huntDesk** (any, R8.gs) ---------- hunting desk (R8-2) ----------
- **huntDuplicateCheck** (any, Hunting.gs) 
- **huntQueue** (any, Hunting.gs) ---------- the review queue (§8) ----------
- **huntReasonAdd** (any, R8.gs) 
- **huntReasons** (any, R8.gs) 
- **huntRecords** (any, Hunting.gs) 
- **huntSendBackToHunter** (any, Hunting.gs) 
- **huntSendPick** (any, Hunting.gs) 7 Dec (owner): "whatever I overwrite with my own selection, take it as final and work around it." A pick made on the Send page is written into the pending card itself (PENDING_SEND card_json.pick), so it survives a reload, every manager's screen shows it, and the night's top-up sends that card to THAT lister on THAT account with THAT campaign and deadline. An empty value clears that one field; `clear` drops the whole
- **huntSendToLister** (any, Hunting.gs) 
- **huntTakeBack** (any, Hunting.gs) 23 Nov (owner, the Listing desk): "we can take the listing's task back". A listing_new task sitting with a lister (or undrafted at go-live) is WITHDRAWN: the task row is deleted, the holder is told, and the hunt goes BACK into the PENDING_SEND tray so Send to listers offers it again — unlike goLiveDelete, which stamps the hunt so it is never re-sent. The hunt's approval is not touched. Refuses a listing already carry
- **ideaDecide** (any, R8.gs) 
- **ideaList** (any, R8.gs) 
- **ideaSubmit** (any, R8.gs) 
- **ideasQueue** (any, Attendance.gs) The review queue. A blank or unknown status cell reads as `new` so nothing an odd cell value touches can drop out of Management's sight.
- **importRegistry** (super, Router.gs) 
- **instructionsFeed** (any, Advertising.gs) Read-only by contract: Management writes these from their own version (§8.5, §26 addInstruction), which appends to the PPC Central tab and to the portal INSTRUCTIONS tab. This action never writes.
- **listDesk** (any, R8.gs) 
- **listPending** (any, Router.gs) 
- **listThreads** (any, Messaging.gs) 
- **listerClearFlag** (any, Listing.gs) Take a need-time / need-info / draft flag back off a task once it is resolved.
- **listerDraft** (any, Listing.gs) 
- **listerNeedInfo** (any, Listing.gs) 
- **listerNeedTime** (any, Listing.gs) 
- **listerRejectRequest** (any, R8.gs) ---------- lister reject-back with management approval (R8-3b) ----------
- **logWrongOrder** (any, Recheck.gs) §11.3 — the seven fields, entered by whoever found the mistake while rechecking. `Processed By` is the accountability field: WHO MADE the error, not who found it. The finder is the authenticated actor (RL-1) and is recorded in ACTIVITY_LOG, which is where the counters are computed from — the daily tabs physically cannot hold either name.
- **markAttendance** (any, Meetings.gs) §20.2 post-meeting: Management marks who actually attended. Attendance is written to its own map inside rsvp_log — an RSVP answer is the person's word and is never overwritten by it.
- **markIdea** (any, Attendance.gs) Review, or mark implemented — which fires the author's shoutout on the Daily Agenda (§28.3, §14). The mark is committed before the shoutout is attempted and never rolled back by it: the record is the point and the celebration is a courtesy, so a shoutout that cannot be posted is reported back rather than allowed to lose the decision. Re-marking an idea that is already implemented does not congratulate the author twic
- **markNotifRead** (any, Messaging.gs) 
- **markThreadRead** (any, Messaging.gs) 
- **meetingGrid** (any, Meetings.gs) 
- **mgmtPendingAS** (any, R8.gs) ---------- management pending desk, AS half (R8-6) ----------
- **mgmtRejectDecide** (any, R8.gs) 
- **myAttendance** (any, Attendance.gs) §28.1 "staff see their own history" — own only. payload.email is ignored by design (RL-1); the grid below is the one path to anyone else's attendance.
- **myCheckpoints** (any, Reports.gs) 
- **myHunts** (any, Hunting.gs) Own submissions only. The record keeps Our Profit / ROI because they are this hunter's OWN calculator output — the one profit figure §4.2 grants a hunter — so it is deliberately not passed through stripForRole_, which would delete exactly that. No other hunter's row, and no live account profit, is ever reachable from here.
- **myListingWork** (any, Listing.gs) ---------- the lister's workspace (§8.2) ----------
- **myMeetings** (any, Meetings.gs) 
- **myPerformance** (any, Performance.gs) The caller's own numbers, daily and weekly, with the trend arrow against the period before. No role gate beyond "approved": this action can only ever describe the person asking.
- **myPotentialCpc** (any, PotentialCpc.gs) ---------- the nominator's own list (§15 Advertising: status of each nomination) ----------
- **myRules** (any, RulesAck.gs) §26.2 — this caller's department law, in the workbook's own order: Do's, Don'ts and Criteria separated, ALL-department rules included for everyone, anything unacknowledged badged New.
- **mySignals** (any, Signals.gs) The pinned cards for the caller, already stripped for their role. Two reads and no business sheet: SIGNALS for the ledger and DASH_CACHE for the cards the engine already computed.
- **mySops** (any, RulesAck.gs) 
- **myTasks** (any, Tasks.gs) ---------- employee flow ----------
- **myTimetable** (any, Schedules.gs) 
- **opsCounters** (any, Alerts.gs) §13.3 — the five counters. The two that open workbooks (all orders came, orders rechecked) are served from DASH_CACHE where the refresh trigger has already put them; the three the portal computes from its own tabs are always live, because they cost one memoised read each.
- **pendingApprovals** (any, Tasks.gs) ---------- approver flow (§8.0b) ----------
- **ping** (public, Router.gs) 
- **poll** (any, Messaging.gs) 
- **potentialCpcQueue** (any, PotentialCpc.gs) ---------- management review queue (§9) ----------
- **ppcTable** (any, Advertising.gs) ---------- §8.5 the per-account decision table ----------
- **reactivateStaff** (super, StaffAdmin.gs) §4.1b — Reactivate lives in the Removed staff archive and is a super admin's call alone.
- **reassignTasks** (any, StaffAdmin.gs) One call moves every open task off a removed person. task_ids narrows it to a subset when Management wants to split the work between several people.
- **recheckQueue** (any, Recheck.gs) Today's row on each of the four stage tabs, for the processor it belongs to. A row already signed by another checker is hidden from a processor (it is not theirs to file) and always visible to Team Lead / Management.
- **recordPurchase** (any, Orders.gs) Purchase step: Cost + the AliExpress order number + the purchasing account, and the replacement supplier link when the first supplier failed. Nothing else on the row is touched.
- **recordTracking** (any, Orders.gs) Tracking step: the tracking number, then the tracking upload to eBay. `uploaded:true` is the moment the spec gives Wahab — it stamps the Delivery Status dropdown token that records it.
- **refreshDashboard** (any, Dashboard.gs) §13.4 Refresh-now — Management (and the Ops Head tier, §4.4) only. A recompute opens every connected workbook, so it is held to one run a minute: the cache is at most 15 minutes old and a second click inside that window would spend the account's outbound quota for nothing.
- **refundRequestCreate** (any, Refunds.gs) STEP 1 — CS applies.
- **refundRequestDecide** (any, Refunds.gs) STEP 2 — Management decides; approval becomes Wahab's task automatically.
- **refundRequestList** (any, Refunds.gs) 
- **refundRequestProcess** (any, Refunds.gs) STEP 3 — the handler records the eBay refund; the task completes.
- **register** (token, Router.gs) 
- **removedStaff** (any, StaffAdmin.gs) §4.1b — the "Removed staff" archive. Reactivate is offered to a super admin only and there is no permanent purge here by design. The counts prove the audit trail is intact rather than asserting it.
- **replacementCreate** (any, Replacements.gs) STEP 1 — a CS person raises it. Nothing touches an order book yet: the request waits for Management on this desk.
- **replacementDecide** (any, Replacements.gs) STEP 2 — Management decides. APPROVE = the item is confirmed (title/variation/link/qty may be corrected here), the row lands on the order book, and the task goes to Wahab.
- **replacementFulfil** (any, Replacements.gs) STEP 3 — Wahab records the purchase (cost · AliExpress order id) and later the tracking; tracking closes the task. Every field stays on the archive row for ever.
- **replacementList** (any, Replacements.gs) 
- **reportsGrid** (any, Reports.gs) 
- **resolveAlert** (any, Alerts.gs) §13.2 one-click resolve. Three things happen, in this order: 1. the alert is found on the account's own report and must still be ACTIVE there; 2. the mirror's Status cell is set to RESOLVED through SheetBridge — which means shadow mode is honoured for free: with pipeline_write_external off the intent is logged as SHADOW_WRITE and returned as wouldWrite, and nothing reaches the live workbook; 3. WHO resolved it is rec
- **retireRule** (any, RulesAck.gs) §26.1 tombstone: status flips to retired and the rule stays in history. RULES has no retired_by/retired_at column and none may be added, so who and when live in the ack_log JSON.
- **returnKeywords** (any, CpcResearch.gs) §14: the lister is notified WITH the comment attached — the comment is mandatory.
- **returnTask** (any, Tasks.gs) 
- **returnsFeed** (any, CustomerService.gs) ---------- §10.3 the Returns & INAD feed (read, and §15 annotate) ----------
- **returnsInad** (any, Orders.gs) ---------- §10.3 Returns & INAD (read for CS + Management; the automation writes it) ----------
- **reviseHunt** (any, Hunting.gs) R7: a hunter fixes their own hunt while it is pending or sent back for revision — the same field intake as submission, but only the fields actually sent are touched, the projection is recomputed when prices moved, and the row returns to the pending queue.
- **revisionDesk** (any, RevisionAuto.gs) 
- **revisionRevisit** (any, Listing.gs) The 72-hour revisit capture (§8.4): Sold before · Sold After/72 Hrs · Observation · Next Step to update. The row moves to `Updated` for its own lister — never to Completed (§8.0b).
- **revisionRouting** (any, Router.gs) Owner 9 Sept 2026: every new listing_revision task routes to one desk (the two-week handover to Muhammad Umar) until the date lapses, then each site's native routing — the lister who listed the item — takes back over on its own. {} reads · {to, until} sets · {clear:1} ends it now. Management only.
- **revisionStatus** (any, Listing.gs) 
- **rotaGrid** (any, Schedules.gs) Staff × days rota screen (§5). Management/Ops Head set it; Team Lead reads it.
- **rsvp** (any, Meetings.gs) 
- **ruleAckGrid** (any, RulesAck.gs) §26.3 — per rule, who has read it and who has not. Without a rule_id: the counts for every active rule, so Management can see at a glance where the law has not landed.
- **runAudit** (any, AuditAgent.gs) "Run audit now" (§22.1) — Management only.
- **salesAnalysisRows** (any, Dashboard.gs) The Monthly Sheet itself, day rows on screen (Hasib's walkthrough ask): the Sales analysis screen shows the P&L table the workbook actually holds — headers verbatim, portal computes nothing here, discrepancy against the tiles stays the dashboard's job. Management gate.
- **saveAccount** (any, StaffAdmin.gs) §3 + §6 — add, rename or archive an account and its four sheet links in one call, or set a single global connection. Accounts are data rows: nothing here is hardcoded, and archiving keeps the links so a historical account's data (Yasin Bhai, Imtiaz Bhai in the order-check workbooks) stays readable. Super admin only (§4.1).
- **saveEvaluation** (any, Performance.gs) The 18-column monthly evaluation. Written to STAFF_EVAL and mirrored to the live workbook's month tab through SheetBridge — the only door to a business sheet. One evaluation per person per month; a second one must say `replace:true`, which updates the portal row in place (§16.2, no hard deletes) and reports the mirrored row as needing a manual correction, because the month tab carries no key column the bridge could s
- **saveListingResearch** (any, Listing.gs) 11 Sept (owner: "listing dept still can't add all the data, backend overloaded"). The keyword research save runs engine-direct from the lister's browser; on a bad night that direct call can fail (session blip, network) and the research never lands — the go-live guard then blocks the draft forever. This is the fallback the client calls when the direct save fails: Apps Script writes the research to D1 through the sync 
- **sendMessage** (any, Messaging.gs) §24: Management can message anyone; any team member can message any other team member.
- **setAgenda** (any, Agenda.gs) ---------- compose (Management / Ops Head / Team Lead) ----------
- **setCampaign** (any, Advertising.gs) ---------- §8.7 + §14 the campaign change ----------
- **setSchedule** (any, Schedules.gs) §5: Management (and Ops Head) only. One row per person per effective_from; superseding a timetable adds a later-dated row, never removes an old one (RL-6, no hard deletes).
- **sheetPreview** (any, SheetBridge.gs) Management-only preview of any connected workbook/tab: display values, so the viewer shows every character as the sheet renders it. Columns are dropped, not blanked, when the role may not see them (RL-4) — matched on normalized headers so 'Profit ' cannot slip through.
- **signalsStatus** (any, Signals.gs) 18 Sept: what the scan last reported — the run text with its timings and diag, when, and how many rows reached the engine mirror. Management only; the answer to "are signals working?".
- **staffDirectory** (any, StaffAdmin.gs) The desk's one read: every active/pending person with their access, plus the registries the checkboxes are built from. Also the self-healing migration — appends the two V2 columns to an older USERS sheet the first time Management opens the desk.
- **staffDossier** (any, R8.gs) 
- **staffReviewHistory** (any, R8.gs) 
- **staffReviewSave** (any, R8.gs) 
- **staffReviewsPending** (any, R8.gs) 
- **startTask** (any, Tasks.gs) While a task is Working, `updated_at` IS the start-of-stint stamp: only start and return write it, and submission reads it to close the clock. Do not stamp it from anywhere else.
- **submitCpcResearch** (any, CpcResearch.gs) The lister SUBMITS; nothing here completes the task. The research is mirrored to the live tab first so a rejected task never loses the lister's work, then the universal gate in Tasks.gs moves the status — and the keyword approvers are notified on top of the assigner, because §8 designates Zain or Management for this gate rather than whoever raised the task.
- **submitHunt** (any, Hunting.gs) ---------- submission ----------
- **submitIdea** (any, Router.gs) 
- **submitPotentialCpc** (any, PotentialCpc.gs) ---------- submit (§9, Advertising) ----------
- **submitRecheck** (any, Recheck.gs) STATUS + comments (per account where the tab has account columns) written back to the Order Rechecking workbook through SheetBridge — whitelisted, locked, shadow-gated, logged.
- **submitReport** (any, Reports.gs) 
- **submitTask** (any, Tasks.gs) 
- **sweepMeetingPending** (super, Meetings.gs) Super-admin manual run of the §20.2 reminder-#2 sweep; the same function is the time-trigger entry.
- **switchPotentialCpcCampaign** (any, PotentialCpc.gs) ---------- the CPC switch (§9 → CAMPAIGN_LOG, §14) ----------
- **taskAdmin** (any, Tasks.gs) Management authority (owner, 4 Sept): open ANY task — including one the system created — and end it, withdraw it, delete it, edit its details, or push out its deadline. Management / super only. ops: 'end' (close as Completed) · 'withdraw' (close + a withdrawn note) · 'delete' (remove the row) · 'edit' (title / details / priority / assigned_to / deadline_pkt) · 'extend' (deadline).
- **taskAdminBulk** (any, Tasks.gs) 12 Sept (owner: bulk delete "keeps saying Working on 25… sleeps for a century… tasks still there"). The Manage tab used to fire ONE taskAdmin call PER task — 25 round trips, each taking the global lock and re-reading the whole sheet — then reloaded a mirror it never purged. This is the bulk version: ONE sheet read, ONE lock, every change applied in a single pass (deletes bottom-up so nothing shifts under a later targ
- **teamPerformance** (any, Performance.gs) Everyone's numbers for one period, sortable. Management, Ops Head (§4.4 performance grids) and Team Lead (§12.1) only. `refresh:true` is the §13.4 Refresh-now button and is Management-only.
- **threadMessages** (any, Messaging.gs) Participant-only (§24, [OPEN-10]). Any other caller is refused and logged.
- **todayAgenda** (any, Agenda.gs) ---------- every approved user ----------
- **todayOrders** (any, Orders.gs) ---------- §10.1 the processor's daily workspace ----------
- **toolHtml** (any, Embeds.gs) The HTML itself. Identity and role come from ctx only (RL-1) — a payload that names a role is ignored. Every open is written to ACTIVITY_LOG so tool access is auditable, and every refusal is logged with the role that tried it.
- **toolManifest** (any, Embeds.gs) Which tools THIS caller may open. A tool the role may not open is absent from the list, not disabled in it; a tool nobody has registered yet is present with a friendly line — §6 says a missing connection reads "not set up yet", never as an error.
- **updateCase** (any, CustomerService.gs) ---------- §8.6 update ----------
- **updateStaff** (any, StaffAdmin.gs) Management edits any field; role and email stay super-admin only (§4.1). Every change lands in ACTIVITY_LOG as its own old→new row and the person is told what changed.
- **whoami** (token, Router.gs) 
- **writeMode** (any, Router.gs) 
- **wrongAdvertising** (any, Advertising.gs) ---------- §8.7 + §14 the Wrong Advertising alarms ----------
- **wrongOrderCounters** (any, Recheck.gs) §11.3 / §13.3 / §12.1 — per person, per mistake type, per month. The workbook has no summary tab and no formulas anywhere, so every number here is computed: incidents come from the daily tabs (the business record), and 'Processed By' / 'found by' come from the portal's ACTIVITY_LOG, matched on order id. Rows the portal never logged are reported as unattributed rather than guessed at. Counts only — no Mistake text eve

# Part F — Every page of the portal, 102 views

### Account health — `accountHealth`
File: `frontend/view-accountHealth.js` · Who: Management, Ops Head

view-accountHealth.js — V2 Phase C (§9-C "account health, own menu"): one row per selling account with the numbers Management actually checks — live from the Engine, with the nightly snapshot trend behind each figure. Server-gated to Management/Ops (account totals live here).

Engine actions: accountHealth, ebayConsentLinks, ebaySubmitConsent, runJobNow, selfTest, serviceCases

### Account report — `accountReport` (not listed in the sidebar)
File: `frontend/view-kpis2.js` · Who: Management, Ops Head

view-kpis2.js — TRUTH v2 WO-05: Account report + Account KPIs merged into ONE page on the register. Loads after view-alerts.js (build order is alphabetical), so these registrations replace the old ones; the old code paths go entirely at Phase 6 cleanup. Every number here is a register metric for the chosen account × range: SOLD_SHEET (with SOLD_API sub-line), ACTUAL_PROFIT (Σ Raw Profit), VAT_TO_HMRC, MARGIN, ALI_COST, ROWS_COVERAGE, LATE_NOW — plus the RATING block from eBay's standards. Chart: daily Sold bars + Actual line, Pakistan days; ads stays on its own old panel until the ads module flips.

Engine actions: pageMetrics

### All Account Listings — `activeListings`
File: `frontend/view-activeListings.js` · Who: Management, Ops Head, Team Lead, Advertising Manager, CS, Order Processor, Listing Manager

view-activeListings.js — V2 second-module req 2/3: the live Active Listings database, served by the ENGINE (D1, ~150ms) with the /exec fallback built into api(). Columns are whatever the server sent AFTER its role stripping — profit and campaign fields simply do not arrive for roles outside the §6 matrix, so this file renders what exists and derives nothing. Source chip per row: API (eBay, refreshed on the 15-minute cron) or SHEET (Sir Hasib / facts from the workbooks). Read-only in this version; Zain's inline campaign edit is Phase C.

Engine actions: activeListings

Google-side actions: accountList

### Advertising signals — `adSignals`
File: `frontend/view-signals.js` · Who: Advertising Manager, Management, Ops Head, Team Lead

Phase 6 — §27 SIGNALS on the screen, plus the §28.1 two taps in the top bar. 20 Nov (owner): "Delete Signals, no longer needed" — the Signals page and the home pins are gone. This file still carries the §28.1 attendance taps in the top bar and the two department signal pages (csSignals, adSignals), which read the same feed and are untouched. Exports: renderSignalCards(container), now a no-op that clears any pins left on the HOME screen. Backend: mySignals, acknowledgeSignal · clockIn, clockOut, myAttendance. §27 calls these "the loudest elements on any screen", so the pinned cards are drawn ABOVE the greeting, in Royal alert styling, and stay until this person acknowledges them. Three constraints the code cannot show on its own: · The server (Signals.gs) serves the two money signals only to profit-cleared roles, so where a money type is on screen at all, printing its `value` as money is safe. Everything else is printed ONLY when the field is actually present in the payload — a lister receives the returns card with counts and reasons and no money keys at all (RL-4 strips them server-side), and the card is laid out so those rows are absent rather than empty. · SIGNALS.item_id carries the eBay number when the account's Main Sheet knew it and the item's own TITLE when it did not (the Sales Analysis daily tabs carry no number — REALITY over §27). So it is echoed back to acknowledgeSignal verbatim but only shown as a number when it is one. · The one-tap actions are the server's own list (SIG_ACTIONS) and are never invented here; each opens the screen that owns that job. A label this build has no screen for renders as a step to do, not as a button that does nothing. Performance: one mySignals payload feeds the home pins and this view, cached for a minute; the cards are read …

Engine actions: itemImages

Google-side actions: acknowledgeAllSignals, acknowledgeSignal, clockIn, clockOut, myAttendance, mySignals

### Ads command centre — `adsCentre`
File: `frontend/view-adsCentre.js` · Who: Advertising Manager, Management, Ops Head, Team Lead

view-adsCentre.js — Hasib items 10/18/22: the advertising command centre. Combined tiles → per-account cards → per-item board in eBay's own vocabulary, fed by the intraday snapshot. The waste rows (£3+ today, zero orders) lead the table, red, exactly per his rule.

Engine actions: adsBoard, adsEarnSeries, adsNegativeAck, adsNegativeDay, adtoolListing, adtoolPpcDayReport

Google-side actions: acknowledgeSignal, mySignals

### Accounts (ads) — `adtoolAccounts` (not listed in the sidebar)
File: `frontend/view-adtool-analytics.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-analytics.js — Advertising Tool · Accounts, Categories, Phone cases, Time slots (spec §7, Phase 3). Four hidden views (hidden:true), each behind its own preview flag (adtool_page_accounts / _categories / _cases / _slots). Galaxy tokens only; gold is the only accent, #e0563f the only loss colour; headings bold. Read-only except the Management-only classifier override on the Phone cases page (a taxonomy label, never anything on eBay).

Engine actions: adtoolAccounts, adtoolCases, adtoolCategories, adtoolSlots

### Alerts (ads) — `adtoolAlerts` (not listed in the sidebar)
File: `frontend/view-adtool-morning.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-morning.js — Advertising Tool · Alerts, Past situation, Data health. Three hidden views. The owner's Change Spec, 28 Oct 2026, took two more off this file: "Today at a glance" is now blocks 2 to 5 of the Overview, and "ROAS target" is gone from the portal with the rest of the forecasting. Yesterday's report became PAST SITUATION: the same report for ANY day in the archive, with the 14-day strip, a date box, and that day's advertising signals under it. Galaxy tokens; gold the only accent, #e0563f the only loss colour. Read-only except acknowledge / snooze / rule toggles.

Engine actions: adtoolAlerts, adtoolHealthPage, adtoolReport

Google-side actions: mySignals

### Campaigns — `adtoolCampaignBoard` (not listed in the sidebar)
File: `frontend/view-adtool-campaignboard.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-campaignboard.js — Advertising · Campaigns (owner's batch, 18 Oct 2026). The owner asked for four things that are really one page: an active campaigns page, a page showing all active and paused campaigns with the listings inside them, campaign-to-campaign data, and account-to-account "eBay style" with custom dates. So this page reads as a report: the period's totals, then one row per account, then one row per campaign, and a campaign row opens to show the listings inside it. The honesty block at the foot is the point of the page, not a footnote. Per-campaign money has to be added up from the listings in each campaign until eBay's own campaign report lands, and some listings are live in two campaigns at once, so their spend shows on both rows. The page prints which source it used, how much spend is counted twice, and marks every campaign row affected. A campaign's daily budget is shared by its listings, so the budget is judged per listing, never as the whole budget against a per-listing cap. Read-only: nothing on this page is ever sent to eBay. No collective profit anywhere, by the Sales Analysis law. Galaxy tokens only, gold the accent, #e0563f the loss colour. Engine actions: adtoolCampaignBoard, adtoolCampaignListings. Own class prefix: .cbd-

Engine actions: adtoolCampaignBoard, adtoolCampaignListings

### Campaign problems — `adtoolCampaigns` (not listed in the sidebar)
File: `frontend/view-adtool-campaigns.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-campaigns.js — Advertising Tool · Campaigns live (spec §7, Phase 2). Hidden from every sidebar (hidden:true); data only while portal_config.adtool_page_campaigns is on. "Where is it?" lookup by item id, the issues the sync finds, and every campaign with its ad counts. Galaxy tokens only; gold is the only accent, #e0563f the only loss colour. Read-only: nothing here writes to eBay.

Engine actions: adtoolCampaigns, adtoolWhereIs

### Phone cases (ads) — `adtoolCases` (not listed in the sidebar)
File: `frontend/view-adtool-analytics.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-analytics.js — Advertising Tool · Accounts, Categories, Phone cases, Time slots (spec §7, Phase 3). Four hidden views (hidden:true), each behind its own preview flag (adtool_page_accounts / _categories / _cases / _slots). Galaxy tokens only; gold is the only accent, #e0563f the only loss colour; headings bold. Read-only except the Management-only classifier override on the Phone cases page (a taxonomy label, never anything on eBay).

Engine actions: adtoolAccounts, adtoolCases, adtoolCategories, adtoolSlots

### Categories (ads) — `adtoolCategories` (not listed in the sidebar)
File: `frontend/view-adtool-analytics.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-analytics.js — Advertising Tool · Accounts, Categories, Phone cases, Time slots (spec §7, Phase 3). Four hidden views (hidden:true), each behind its own preview flag (adtool_page_accounts / _categories / _cases / _slots). Galaxy tokens only; gold is the only accent, #e0563f the only loss colour; headings bold. Read-only except the Management-only classifier override on the Phone cases page (a taxonomy label, never anything on eBay).

Engine actions: adtoolAccounts, adtoolCases, adtoolCategories, adtoolSlots

### Entire live listings — `adtoolCpc` (not listed in the sidebar)
File: `frontend/view-adtool-cpc.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-cpc.js — Advertising · Entire live listings (owner's Change Spec, 28 Oct 2026: "Entire Live Listings — MERGE: CPC listings + Live listings + Current live listings"). One page where three used to be. Every ACTIVE listing sits in exactly one of three tabs: · On CPC now — it has a live cost-per-click ad · Dynamic listing — no live CPC ad, but it is live in a campaign whose ad rate is dynamic · Listing without CPC — neither and a fourth tab, Archive, holds the listings whose cost-per-click ad has stopped and how they sold afterwards. The three add up to the active count, and the page prints that sum rather than asking the reader to take it on trust: a listing in two buckets or in none is a fault, and a page that cannot be checked hides it. Each of the three carries all accounts together and then account by account. "On CPC now" also carries the money table this page has always had, over a period you choose, because what a live CPC listing costs is the question that follows "which ones are live". Profit is each listing's own, never a total, under the Sales Analysis law. avg CPC / CVR / ROAS / ACoS print "—" the moment their denominator is zero. "Sold since listed" is labelled exactly so (eBay's own count, which resets on a quantity revision). Read-only: nothing on this page is ever sent to eBay. Galaxy tokens only, gold the accent, #e0563f the loss colour. Engine actions: adtoolLiveSplit (the three tabs), adtoolCpcListings (the money and the archive). Own class prefix: .cpc-

Engine actions: adtoolCpcListings, adtoolLiveSplit

### Listing departments — `adtoolDepts` (not listed in the sidebar)
File: `frontend/view-adtool-departments.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-departments.js — Advertising · Listing departments (owner's brief, 14 Oct 2026: "New Listing / Average Listing / Scaling Listing / Top Listings / Declining Listings", with a daily budget of three pounds an item and a weekly allowance of ten pounds for a new item). Every ACTIVE listing sits in exactly ONE of five departments, so the page prints the five counts adding up to the active total: a split a reader cannot add up is a split nobody trusts. The page states the rule it has just applied. All eight numbers behind the ladder and the two budget limits are owner-editable settings, echoed back by the action under `rules`, and every sentence on this page is built from those live values. Nothing is typed here. No period bar: the action takes an account and nothing else. The windows are fixed by the rules themselves (the last 30 days, the 30 before, the last 7 days of spend) and they end at yesterday, because an ad figure for today has not arrived from eBay yet. The read repeats hourly so the page catches the next daily roll-up without being reopened. No profit on this page: the departments are about units and budget. Per-item profit lives on Product history. Nothing here is sent to eBay. Galaxy tokens only, gold the accent, #e0563f the only loss colour.

Engine actions: adtoolDepts

### Data health (ads) — `adtoolHealth` (not listed in the sidebar)
File: `frontend/view-adtool-morning.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-morning.js — Advertising Tool · Alerts, Past situation, Data health. Three hidden views. The owner's Change Spec, 28 Oct 2026, took two more off this file: "Today at a glance" is now blocks 2 to 5 of the Overview, and "ROAS target" is gone from the portal with the rest of the forecasting. Yesterday's report became PAST SITUATION: the same report for ANY day in the archive, with the 14-day strip, a date box, and that day's advertising signals under it. Galaxy tokens; gold the only accent, #e0563f the only loss colour. Read-only except acknowledge / snooze / rule toggles.

Engine actions: adtoolAlerts, adtoolHealthPage, adtoolReport

Google-side actions: mySignals

### Where each listing advertises — `adtoolItemCampaigns` (not listed in the sidebar)
File: `frontend/view-adtool-itemcampaigns.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-itemcampaigns.js — Advertising · Where each listing advertises (owner's Change Spec, 28 Oct 2026: "Where Each Listing Advertises — MERGE: adtoolItemCampaigns + Wrong advertising + Campaign watch"). One page, three sections, in the order a manager asks the questions: 1 Duplication — the listings live in two or more campaigns at once, which is the state that costs money twice. The two controls that fix it sit on the row: pause the ad in one campaign, or take the listing out of that campaign. Both ask first. 2 Where each item stands — every active listing and the campaign or campaigns it was in when those campaigns were last read. 3 Gaps — the active listings in no campaign at all. The three sections are three reads of the same action, one per state, so each carries its own complete count and its own "not on the page" line rather than being carved out of one capped list. EVERYTHING HERE IS A READING, except the two controls in Duplication: those two act on eBay, they are the portal's existing user actions, and each one confirms before it goes. No collective profit anywhere, by the Sales Analysis law. Galaxy tokens only, gold the accent, #e0563f the loss colour. Engine actions: adtoolItemCampaigns (read), adsPauseListing and campaignRemoveItem (the controls). Own class prefix: .wla-

Engine actions: adsPauseListing, adtoolItemCampaigns, campaignRemoveItem

### Listing revisions — `adtoolListingRevisions`
File: `frontend/view-adtool-listingrevisions.js` · Who: Management, Ops Head

view-adtool-listingrevisions.js — Advertising Tool · Listing revisions (owner, 24 Dec 2026). "Whatever revisions you do, all of it is on record: which item ids you were given, how many you did today, yesterday and this month, when the first revision was done, when the second, and the ones you were given and did not revise, with the reason." The revision agent's track record, in two parts: OLD listings the lists the owner gives the agent; the agent writes them down itself (adsListingRevisionsPush) NEW listings the portal's own hand-overs: the keyword campaign at launch, 72 hours, 7 days Everything here is the engine's answer (adtoolListingRevisions). Read-only: the page sends nothing to eBay and changes nothing. Management and Ops Head. This file's own prefix is lrv-.

Engine actions: adtoolListingRevisions

### New listings — `adtoolNewListings` (not listed in the sidebar)
File: `frontend/view-adtool-newlistings.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-newlistings.js — Advertising · New listings (owner's Change Spec, 28 Oct 2026: "New Listings (NEW: listings of the last 14 days, by account, with a Product History link)"). The listings that went live recently, account by account, newest first. It is the SAME list the Listing departments page already builds — adtoolDepts.new_window.items, the engine's one home for "which listings are new" — read here as a page of its own. Nothing is counted a second way, so the two screens can never come to disagree about which listing is new. A new listing is held back from heavy advertising while it settles, so every row carries what it has spent and what it has sold, and the rows that have already gone over a cap are marked. The caps themselves are the engine's own figures, printed from the answer, never typed in here. No collective profit anywhere, by the Sales Analysis law: this page deals in listings, spend and units. Read-only: nothing here is ever sent to eBay. Galaxy tokens only, gold the accent, #e0563f the loss colour. Engine action: adtoolDepts. Own class prefix: .nwl-

Engine actions: adtoolDepts

### Overview — `adtoolOverview` (not listed in the sidebar)
File: `frontend/view-adtool-overview.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-overview.js — Advertising Tool · Overview (the owner's Change Spec, 28 Oct 2026). The portal's landing page, and the merge of the two screens it replaces: "What to do today" (adtoolPlan) gives block 1, "Today at a glance" (adtoolCommand) gives blocks 2 to 5. 1 period bar, account chips and six tiles for the window the reader picks · adtoolPlan 2 the status line, nine tiles, and today by account · adtoolCommand 3 today so far by slot · adtoolCommand 4 ONE hourly chart: money spent beside orders received, per UK hour · adtoolCommand 5 how up to date this is · adtoolCommand Everything else the two old pages carried is gone from this portal, so each figure the merge kept has exactly one home. Account to account, Day by day, the spending limit, What to run and stop today, Switch off, Improving, Worth more money, Budget, Weekdays, Listings spending today, Fleet ad spend by date, the two old hour charts and Every check are all off this page; the listings table now has its own page. No profit figure appears here at all: profit is a listing's own and lives on the pages that show listings. Galaxy tokens; gold the accent, #e0563f the spend bar and the only loss colour, var(--ok) the orders bar. Nothing here is sent to eBay. 31 Oct (owner's brief, section 2): every block above is a function on window.adtOverviewBlocks, and THIS PAGE RENDERS THROUGH THOSE SAME FUNCTIONS. The Peak-time overview at the top of the Peak time listings page draws the same blocks from the same engine answers asked for one cohort, so there is one code path, one set of tiles and one set of graphs. A tile cannot read one way here and another way there, because there is only one of it. The .ov- rules below are this file's own and travel with it: both builds splice every view-adtool-*.js file, and …

Engine actions: adtoolCommand, adtoolHourWindow, adtoolOverview, adtoolPlan, adtoolVideoBoard

### Peak time listings — `adtoolPeak` (not listed in the sidebar)
File: `frontend/view-adtool-peak.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-peak.js — Advertising · Peak time listings (owner's Change Spec, 28 Oct 2026: "Peak Time Listings — adtoolPeak: the system switches management's peak list on/off"). One page, two tabs. "System suggested" is every advertised listing whose units land mostly in one part of the day, with the money it spends outside that part. "Management's list" is the list the team keeps by hand, and THAT is the list the system now switches: at the start of a listing's hours its ad goes ACTIVE, at the end it goes PAUSED. Switching an ad is a write to eBay, so it goes through the only sanctioned path there is: the per-account live-apply switch. On an account whose switch is off nothing is sent — the change is written down as what WOULD have been sent — and every row on this page says which of the two it is, in plain words, rather than leaving a reader to assume. The hours are picked, never typed: each range is a pair of dropdowns, and the page shows the exact text it will send. The thresholds behind the suggestions are printed from the live config the answer carries, never typed in here. 31 Oct: a listing's hours now say WHICH CAMPAIGN they switch (owner: "give option in peak listings to select campaign, in which campaign we need to run this product?"). The picker offers the running pay-per-click campaigns that listing has an ad in, read from the engine so the page can never offer one the save would turn down, and left alone it means every pay-per-click campaign the listing is in, which is what this list has always done. 31 Oct, section 2 of the owner's brief: a PEAK-TIME OVERVIEW sits at the top of this page. "Our Overview already exists. We need a replica of it on a smaller level, where the only focus is the listings that are playing on peak time." It is not a second …

Engine actions: adtoolCommand, adtoolCpcBlacklist, adtoolHourWindow, adtoolItemCampaigns, adtoolPeak, adtoolPeakAdd, adtoolPeakCampaigns, adtoolPeakHold, adtoolPeakProfile, adtoolPeakRemove, adtoolPeakRerun, adtoolPlan

### Product history — `adtoolProduct` (not listed in the sidebar)
File: `frontend/view-adtool-product.js` · Who: Management, Ops Head, Advertising Manager, Team Lead

view-adtool-product.js — Advertising Tool · Product history (spec §7, Phase 1). Hidden from every sidebar (hidden:true) and routable only by hash while its preview flag (portal_config.adtool_page_product) is on; the engine refuses the data otherwise. Galaxy tokens only: gold is the only accent, #e0563f the only loss colour, headings bold. Charts are Apache ECharts bundled at assets/echarts.min.js (loaded once, on first use — CSP allows 'self'). THE ITEM TRAVELS IN THE HASH, AND NOWHERE ELSE (owner's Change Spec, 28 Oct 2026: "many tabs at once, each with its own data, the cache never brings back the same item"). #adtoolProduct/<item id> opens THAT listing; the bare #adtoolProduct opens empty, with the search box and the recently advertised chips and nothing restored. This page used to keep the last item in localStorage, so a second tab showed the first tab's listing and the bare page kept resurrecting whatever was last opened. There is no storage read or write left in this file: delete one and the other comes back. No forecast anywhere: the spec removes sales forecasting from the whole portal, this page's forecast band included.

Engine actions: adtoolActionLog, adtoolListing, adtoolNarrative, adtoolSearch

### Dynamic Listings Price automation — `adtoolPulse` (not listed in the sidebar)
File: `frontend/view-adtool-pulse.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-pulse.js — Advertising · Price automation (owner, 22 Nov 2026). The peak-time penny pulse: the listings in the Dynamic and General (cost-per-sale) campaigns take a 10p cut at the start of peak time, a quarter of them an evening on a four-day wheel; twenty minutes after any price move the listing is put back into the campaign eBay dropped it from; next morning the price goes back up and the re-add runs again. Only a listing whose own thirty days say it can afford the cut takes it, and the reason is written on every refusal. LIVE since 24 Nov (owner): when the engine's mode is live and an account's own switch is on, every step is SENT to eBay. 10 Dec (owner): every sentence on the page now follows the engine's `shadow` flag — the banner, the settings note and the warnings used to keep saying "shadow, nothing sent" while the job was live. There is no live switch on this page. Read-mostly: the two writes are the five settings (Management / Ops Head, clamped server-side) and Run now, which runs the job without waiting for the five-minute slot (and so sends when live). Galaxy tokens only, gold the accent, #e0563f the loss colour. Engine actions: adtoolPulse, adtoolPulseSet, adtoolPulseRun. Own class prefix: .ppl-

Engine actions: adtoolPulse, adtoolPulseRun, adtoolPulseSet

### Past situation — `adtoolReport` (not listed in the sidebar)
File: `frontend/view-adtool-morning.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-morning.js — Advertising Tool · Alerts, Past situation, Data health. Three hidden views. The owner's Change Spec, 28 Oct 2026, took two more off this file: "Today at a glance" is now blocks 2 to 5 of the Overview, and "ROAS target" is gone from the portal with the rest of the forecasting. Yesterday's report became PAST SITUATION: the same report for ANY day in the archive, with the 14-day strip, a date box, and that day's advertising signals under it. Galaxy tokens; gold the only accent, #e0563f the only loss colour. Read-only except acknowledge / snooze / rule toggles.

Engine actions: adtoolAlerts, adtoolHealthPage, adtoolReport

Google-side actions: mySignals

### Revision updates — `adtoolRevisions`
File: `frontend/view-adtool-revisions.js` · Who: Advertising Manager, Management, Ops Head, Team Lead

view-adtool-revisions.js — Advertising Tool · Revision updates (owner, 23 Dec 2026). "When the item went live, how many sit in the 72-hour revision, how many are coming, how many in the 7-day revision, how many archived — and the agent updates the portal as it works, so we see the work live." Everything here is the engine's one answer (adtoolRevisionBoard): the rules' states, the hand-over rows and the agent's own steps. Read-only; it sends nothing anywhere. Galaxy tokens; this file's own prefix is rv-.

Engine actions: adtoolRevisionBoard

### Decision — `adtoolRunToday` (not listed in the sidebar)
File: `frontend/view-adtool-runtoday.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-runtoday.js — Advertising Tool · Decision (owner's Change Spec, 28 Oct 2026: the merge of "Running today" and "Stop today"). One row per advertised listing from adtoolRunToday: the verdict (run / stop / watch), the sentence that explains it from the last four same weekdays, last week's same day, today so far from the 5-minute grain, the hours to run and to avoid, the best historical week, the morning batch's own decision, the lever a hand can move and whose hand. Running today as it was, plus exactly the three changes the spec names: (a) the last-four-same-weekdays chart enlarged, with every bar's own profit on it; (b) Stop today's tiles beside Running today's three — BOTH Stop tiles, each saying which check it counts, from adtoolStopToday; (c) Reduce and Push filter buttons beside All / Stop / Run / Watch, filtering on the morning decision rather than on the weekday verdict. The live-apply panel and the apply log are not here: they live on Live apply, which is the only place anything can reach eBay. The period is today, fixed; the page refreshes every 5 minutes while open. Galaxy tokens only; gold the accent, #e0563f the loss colour.

Engine actions: adtoolPeakHold, adtoolRunToday, adtoolStopToday, adtoolVideoBoard

### Sale events (ads) — `adtoolSales` (not listed in the sidebar)
File: `frontend/view-adtool-sales.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-sales.js — Advertising · Sale event. Account first, and nothing called "in a sale" unless the evidence says so (the owner's brief, 10 November 2026; the weekly batch of 6 November is kept whole inside it). WHY THIS PAGE WAS REBUILT. Sir Hasib has two events both called "Sale event ending 16 Nov 2026", created on 3 November with the same 150 listings in each. eBay enrolled 11 under one and 1 under the other and marked the rest "Skipped: in recent sale". This page said 150 in sale on each, because it believed the event's own list. It now believes three things and nothing else: the daily price record showing the discount against the price held before the event began, a buyer who paid that price, or eBay itself naming the event on the listing. Everything else an event names was SKIPPED, and beside it sits the reason OUR clocks give. ACCOUNT FIRST. The buttons across the top are the same control as on Where each listing advertises, and every block below them answers for the account pressed. The counts on the buttons are the whole fleet's, so the shape of every account is visible before one is chosen. THE MONEY. Profit at the sale price is the engine's one pure rule: the listing's profit per unit now, less four fifths of the discount on the price and the percentage fees that come off with it. The supplier cost does not move. Every figure comes out of the payload and nothing is worked out here. A figure we do not have prints as "not known" and never as zero, because a listing nobody has costed is not a listing that earns nothing. NOTHING IS EVER SENT TO EBAY. The batch is entered by hand on eBay; the only write this page makes is our own record of who entered it and which listings they said they entered, so the next morning's membership check has something to …

Engine actions: adtoolSales

### Time slots (ads) — `adtoolSlots` (not listed in the sidebar)
File: `frontend/view-adtool-analytics.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-analytics.js — Advertising Tool · Accounts, Categories, Phone cases, Time slots (spec §7, Phase 3). Four hidden views (hidden:true), each behind its own preview flag (adtool_page_accounts / _categories / _cases / _slots). Galaxy tokens only; gold is the only accent, #e0563f the only loss colour; headings bold. Read-only except the Management-only classifier override on the Phone cases page (a taxonomy label, never anything on eBay).

Engine actions: adtoolAccounts, adtoolCases, adtoolCategories, adtoolSlots

### Listings spending today — `adtoolSpendingToday` (not listed in the sidebar)
File: `frontend/view-adtool-spendingtoday.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-spendingtoday.js — Advertising · Listings spending today (owner's Change Spec, 28 Oct 2026: "Listings Spending Today (leaves Overview; adds last 3/7/14-day spend beside today)"). The table that used to sit at the foot of the overview, given a page of its own. Overview no longer carries it, so this is its one home: every listing with an ad reading today, biggest spend first, what it has spent over the last 3, 7 and 14 finished days beside it, and what it has done for that money. Sort on any heading. Profit is each listing's own, never a total, under the Sales Analysis law, and the orders that cannot be costed yet are counted beside it rather than quietly left out of the figure. Today's ad figures are still arriving while the page is open, so the page says so and re-reads every five minutes. Read-only: nothing here is ever sent to eBay. Galaxy tokens only, gold the accent, #e0563f the loss colour. Engine action: adtoolCommand. Own class prefix: .stn-

Engine actions: adtoolCommand

### Live apply — `adtoolStop` (not listed in the sidebar)
File: `frontend/view-adtool-stop.js` · Who: Management, Ops Head

view-adtool-stop.js — Advertising Tool · Live apply (owner's Change Spec, 28 Oct 2026). Management only. 10 Dec (owner): this page holds the per-account switch that most automatic eBay writes obey, but it is NOT the only thing that reaches eBay — the senders panel (SENDERS below) names every one. Every account's switch is off until Management turns it on after a read-only preflight. The page carries the per-account switches, the preflight stamp, the caps, the apply log and its undo, the clock the two runs keep, how each decision rule has scored, whether each rule repeats, the days scored, and the team's own action log. What used to sit above all this — the decision tiles and the decision cards — is on Decision now, where the listings are: one home per number. Galaxy tokens; gold the accent, #e0563f the loss colour.

Engine actions: adtoolApplyPage, adtoolFlags, adtoolPeak, adtoolStopToday

### Activated and stopped — `adtoolStopped`
File: `frontend/view-adtool-stopped.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-stopped.js — Advertising · Activated and stopped (owner's Change Spec, 28 Oct 2026: "Activated & Stopped — MERGE: adtoolActivated + adtoolStopped, today + yesterday + archive"). One page where two used to be. It opens on today and the day before, each showing what was STARTED and what was STOPPED on that UK day, side by side; the 14-day strip and the date box open any other day, and the day before it comes with it. The two directions are two reads of the same action, so the same sums answer both halves and the page cannot come to disagree with itself. The reader is told, on the page and not in a footnote, which changes the tool itself made and which were seen on eBay, because the sync cannot see who changed something on eBay and must never guess. Read-only: nothing on this page is ever sent to eBay. No profit above item level, by the Sales Analysis law; this page deals in stops, starts, spend, units and hours. Galaxy tokens only, gold the accent, #e0563f the loss colour. Engine action: adtoolChangeDay. Own class prefix: .cdy-

Engine actions: adtoolChangeDay

### Videos — `adtoolVideos`
File: `frontend/view-adtool-overview.js` · Who: Management, Ops Head, Advertising Manager

view-adtool-overview.js — Advertising Tool · Overview (the owner's Change Spec, 28 Oct 2026). The portal's landing page, and the merge of the two screens it replaces: "What to do today" (adtoolPlan) gives block 1, "Today at a glance" (adtoolCommand) gives blocks 2 to 5. 1 period bar, account chips and six tiles for the window the reader picks · adtoolPlan 2 the status line, nine tiles, and today by account · adtoolCommand 3 today so far by slot · adtoolCommand 4 ONE hourly chart: money spent beside orders received, per UK hour · adtoolCommand 5 how up to date this is · adtoolCommand Everything else the two old pages carried is gone from this portal, so each figure the merge kept has exactly one home. Account to account, Day by day, the spending limit, What to run and stop today, Switch off, Improving, Worth more money, Budget, Weekdays, Listings spending today, Fleet ad spend by date, the two old hour charts and Every check are all off this page; the listings table now has its own page. No profit figure appears here at all: profit is a listing's own and lives on the pages that show listings. Galaxy tokens; gold the accent, #e0563f the spend bar and the only loss colour, var(--ok) the orders bar. Nothing here is sent to eBay. 31 Oct (owner's brief, section 2): every block above is a function on window.adtOverviewBlocks, and THIS PAGE RENDERS THROUGH THOSE SAME FUNCTIONS. The Peak-time overview at the top of the Peak time listings page draws the same blocks from the same engine answers asked for one cohort, so there is one code path, one set of tiles and one set of graphs. A tile cannot read one way here and another way there, because there is only one of it. The .ov- rules below are this file's own and travel with it: both builds splice every view-adtool-*.js file, and …

Engine actions: adtoolCommand, adtoolHourWindow, adtoolOverview, adtoolPlan, adtoolVideoBoard

### Advertising — `advertising` (not listed in the sidebar)
File: `frontend/view-advertisingMoney.js` · Who: Advertising Manager, Management, Ops Head

view-advertisingMoney.js — review 3: "advertising page is still failed and doing nothing, i need it to be proper money showing graph". Loads AFTER view-advertising.js (alphabetical splice order) and re-registers VIEWS.advertising, so the sheet-bound PPC screen is replaced by an Engine-fed money dashboard: spend vs eBay-attributed ad revenue per day, ROAS line against the SOP 5× target, per account or combined, any window.

Engine actions: adsBoard

### Alerts centre — `alerts` (not listed in the sidebar)
File: `frontend/view-alerts.js` · Who: Management, Ops Head, Team Lead, Sales Operations, Advertising Manager, CS

view-alerts.js — §13.2 the Management Alerts Centre and the per-account KPI cards · §13.3 the operations counters. Views: alerts (Alerts centre) · kpis (Account KPIs). Backend: alertsCentre · resolveAlert · accountKpis · opsCounters. REALITY WINS over §13.2 in the places Alerts.gs already settled, and this screen follows it: · the severity words are the workbook's own — '🔴 CRITICAL', '🟠 WARNING', '⏰ REMINDER', '🔵 INFO', and 'ALARM' on a §8.7 row. They are printed verbatim and never rewritten into portal vocabulary; the SERVER's severity_rank decides the dot, so a severity nobody has seen before still renders as itself instead of being forced into a known one. · §13.2 lists seven alert columns; _ALERTS has nine, and resolved_at is filled on rows that are still ACTIVE. So `status` alone decides what appears here, and resolved_at is printed as information — never read as a state. · the portal cannot write _ALERTS (SheetBridge refuses tabs starting with '_'). Resolve sets the human mirror's Status cell and records WHO in SIGNALS. A row the portal has resolved but the agent has not rebuilt yet comes back marked resolution_pending and stays on screen, marked, rather than vanishing from under the person who just clicked it. · §13.2 says "~44 daily metrics"; _LEDGER has 73 columns and "impressions" is two of them. Every KPI card drawn here is one the server sent — not one metric name is spelled in this file. · rates arrive as _LEDGER stores them (decimals: tacos 0.1935) and are shown as percentages here, matching the workbook's own '0.00%' format. Money arrives rounded once, at the end. §13.4: both screens read what the 15-minute refresh already computed. The fleet KPI view is DASH_CACHE and opens no workbook at all; Recompute is offered only to Management because the server …

Engine actions: alertMail, alertMailResolve, alertMailResolveAll

Google-side actions: alertsCentre, assignableStaff, createTask, resolveAlert

### Pending approvals — `approvals` (not listed in the sidebar)
File: `frontend/view-truthDesk.js` · Who: see the file

view-truthDesk.js — TRUTH v2 WO-02: Pending approvals + Management desk + Departments merged into ONE Management desk with three tabs. Loads after view-deptBoard.js / view-mgmtDesk.js / view-tasks.js (alphabetical build), so these registrations replace theirs; old loaders are deleted at Phase 6 (R9). Waiting on you — every approval type in one list, oldest first, decided inline. Queues — each tile is the count of the list it opens (TILE_EQUALS_LIST). Departments — the D1 register (deptPendingEngine → metricDeptTasks), verified 15-min against an independently written SQL GROUP BY (TASKS_OPEN_BY_DEPT on Truth Check).

Engine actions: deptPendingEngine, mgmtPendingEngine

Google-side actions: approveTask, huntQueue, listDesk, mgmtPendingAS, mgmtRejectDecide, pendingApprovals, returnTask, taskAdmin

### Send to listers — `approvedArchive`
File: `frontend/view-approvedArchive.js` · Who: Management, Ops Head, Team Lead, Listing Manager

view-approvedArchive.js — 22 Oct (owner): "approved items will have a proper presentational archive, and from that page I will select a lister and then send the listing." Approval no longer assigns a lister (actionDecideHunt_ only approves); this page is the second step. Two sections: PENDING SEND — approved items with no listing task yet, each a product card with a send form (account · campaign type · lister → Send, which creates the listing_new task via huntSendToLister); and SENT — items already handed to a lister, with who holds it and the status. Reads approvedArchive. Reuses the shared hu-* card styles. Profit/ROI ride only for roles the server lets see them.

Engine actions: listingLoad

Google-side actions: accountList, approvedArchive, assignableStaff, huntSendPick, huntSendToLister

### Order earning calculator — `calculator`
File: `frontend/view-calculator.js` · Who: Management, Ops Head, Team Lead, Advertising Manager, Product Hunter, Item Lister, Listing Manager, Order Processor, Pricing, CS

view-calculator.js — V2 req 20: the Order-Earning calculator. This is a FAITHFUL PORT of Sir Hasib's own M98M-Order-Earning-Calculator-v18.0-Management.html ("even I gave you the whole file"). The previous portal version asked the backend Brain for a flat per-account FVF and knew nothing of his category bands, the 40p per-order fee above £10, sale discounts, the Promoted-General ad rate, CPC's own VAT, or the VAT-to-HMRC section — every number it printed disagreed with the tool his team actually uses. The maths below is his file's maths, symbol for symbol: banded (marginal) FVF per category, per-order fee 10p/30p/40p, 0.35% regulatory, ad rate % of sale, 20% VAT on all fees, CPC × 1.2, and the sheet's own VAT convention S = C − G − J − Priority VAT.


### CPC research — `cpc` (not listed in the sidebar)
File: `frontend/view-cpc.js` · Who: Item Lister, Listing Manager, Management

view-cpc.js — §8.3 CPC RESEARCH WORKSPACE + the §8 / §8.0b KEYWORD APPROVAL LOOP. Views: cpc (CPC research, the lister's workspace) · keywordApprovals (Zain's queue). Backend: cpcWorkspace · submitCpcResearch · approveKeywords · returnKeywords · competitorList (plus myTasks / pendingApprovals from Tasks.gs, which are the only task lists that exist).


Google-side actions: approveKeywords, competitorList, cpcWorkspace, myTasks, pendingApprovals, returnKeywords, submitCpcResearch

### Defense desk — `csDefenseDesk`
File: `frontend/view-zz-csTools.js` · Who: CS, Management, Ops Head, Team Lead

view-zz-csTools.js — 2 Sept (owner): Husnain's three CS agents become NATIVE live desks. The playbooks are his own, verbatim, seeded into D1 (cs_playbook) and editable in the portal by Management/Ops Head/Team Lead; every copy is logged (cs_tool_log) so usage is a live dashboard; the Recovery desk adds a per-order tracker fed by the live order truth. #csReplyDesk — CS Reply Agent v1.7 (80 scenarios) #csDefenseDesk — eBay Defense Agent v1.8 (69 scenarios, staged appeal flows, tips) #csRecoveryDesk — AliExpress Recovery Agent v1.2 (39 scenarios + recovery trackers) Money figures on these desks are OPERATIONAL (eBay refunds, Ali recoveries) — labeled so; book P&L stays on the Sales-analysis pages per the sheet law.

Engine actions: csFillContext, csPlaybook, csPlaybookSave, csToolLog, csToolStats, recoveryBoard, recoveryUpsert

### Customer service desk — `csDesk`
File: `frontend/view-csDesk.js` · Who: Management, Ops Head, CS

view-csDesk.js — V2 Phase D1: the CS LIVE desk, straight from eBay (Post-Order + Trading + Analytics via the Engine). The sheet-driven CS screen keeps the human workflow; this one answers "what does eBay say RIGHT NOW": every open case / return / item-not-received with its respond-by clock, unanswered buyer messages, eBay's own seller-standards verdict, and any listing violations verbatim. CS + Management/Ops, enforced server-side.

Engine actions: ackViolation, autoMsgConfig, autoMsgSet, csDesk, csRefund, csReply, ordersBoard

### AliExpress recovery — `csRecoveryDesk`
File: `frontend/view-zz-csTools.js` · Who: CS, Order Processor, Management, Ops Head, Team Lead

view-zz-csTools.js — 2 Sept (owner): Husnain's three CS agents become NATIVE live desks. The playbooks are his own, verbatim, seeded into D1 (cs_playbook) and editable in the portal by Management/Ops Head/Team Lead; every copy is logged (cs_tool_log) so usage is a live dashboard; the Recovery desk adds a per-order tracker fed by the live order truth. #csReplyDesk — CS Reply Agent v1.7 (80 scenarios) #csDefenseDesk — eBay Defense Agent v1.8 (69 scenarios, staged appeal flows, tips) #csRecoveryDesk — AliExpress Recovery Agent v1.2 (39 scenarios + recovery trackers) Money figures on these desks are OPERATIONAL (eBay refunds, Ali recoveries) — labeled so; book P&L stays on the Sales-analysis pages per the sheet law.

Engine actions: csFillContext, csPlaybook, csPlaybookSave, csToolLog, csToolStats, recoveryBoard, recoveryUpsert

### CS Reply desk — `csReplyDesk`
File: `frontend/view-zz-csTools.js` · Who: CS, Management, Ops Head, Team Lead

view-zz-csTools.js — 2 Sept (owner): Husnain's three CS agents become NATIVE live desks. The playbooks are his own, verbatim, seeded into D1 (cs_playbook) and editable in the portal by Management/Ops Head/Team Lead; every copy is logged (cs_tool_log) so usage is a live dashboard; the Recovery desk adds a per-order tracker fed by the live order truth. #csReplyDesk — CS Reply Agent v1.7 (80 scenarios) #csDefenseDesk — eBay Defense Agent v1.8 (69 scenarios, staged appeal flows, tips) #csRecoveryDesk — AliExpress Recovery Agent v1.2 (39 scenarios + recovery trackers) Money figures on these desks are OPERATIONAL (eBay refunds, Ali recoveries) — labeled so; book P&L stays on the Sales-analysis pages per the sheet law.

Engine actions: csFillContext, csPlaybook, csPlaybookSave, csToolLog, csToolStats, recoveryBoard, recoveryUpsert

### eBay Live Customer Service — `csShadow`
File: `frontend/view-csShadow.js` · Who: Management, Ops Head, Team Lead, CS, Customer Service

view-csShadow.js — eBay Live Customer Service (owner, 4 Dec 2026; rebuilt the same night; renamed 7 Dec). Every buyer enquiry on every account, read through eBay's API by the shadow responder (m98m-profit tools/cs_shadow_live.py, a tick every 15 minutes), with the whole conversation, two or three replies the responder would send, and the team's actual reply when one exists. Owner, 4 Dec night: "every figure I press must open its own specifics. Put the KINDS of enquiry on top: I press 'Where is my order', it shows me every account's count; I press the account's number and all its cases open below with the replies. Approve means you go and send it. Add 'Ignore for now': I only want to watch some cases — set them aside, and do not show them again until a new enquiry lands on them. The charts are outdated — study the Business overview / Sales analysis charts and make these of that nature." So: the Issues board (kind → accounts → cases), Approve & send (one confirm, then approve + send through the Engine), Ignore for now (Engine keeps ignored_at + the message count; the case returns by itself when the conversation grows), and ECharts for the three charts (per day, by kind, how the team answers), each bar a filter. Engine: csShadowBoard · csShadowCase · csShadowDecide · csShadowExecute · csShadowPolicySet. 7 Dec (owner): the Customer Service team (roles CS / Customer Service) and the Team Lead have the page in full — approve, send, policies, lookup — "no element withheld"; the engine admits the same roles.

Engine actions: csAutoSwitch, csCancelAct, csCancelBox, csCaseLookup, csCaseRefund, csCaseReplacement, csEbayNotices, csPostOrderAct, csPostOrderBoard, csPostOrderDetail, csPostOrderDone, csRefundBox, csRefundBoxSend, csRefundSheetDecide, csShadowBoard, csShadowCase, csShadowDecide, csShadowEffort, csShadowExecute, csShadowMove, csShadowPolicySet, csShadowRead, csStepIn, csStepInRefund, csStepInSend, csStepInSet, csUploadImage

### CS signals — `csSignals`
File: `frontend/view-signals.js` · Who: CS, Management, Ops Head, Team Lead

Phase 6 — §27 SIGNALS on the screen, plus the §28.1 two taps in the top bar. 20 Nov (owner): "Delete Signals, no longer needed" — the Signals page and the home pins are gone. This file still carries the §28.1 attendance taps in the top bar and the two department signal pages (csSignals, adSignals), which read the same feed and are untouched. Exports: renderSignalCards(container), now a no-op that clears any pins left on the HOME screen. Backend: mySignals, acknowledgeSignal · clockIn, clockOut, myAttendance. §27 calls these "the loudest elements on any screen", so the pinned cards are drawn ABOVE the greeting, in Royal alert styling, and stay until this person acknowledges them. Three constraints the code cannot show on its own: · The server (Signals.gs) serves the two money signals only to profit-cleared roles, so where a money type is on screen at all, printing its `value` as money is safe. Everything else is printed ONLY when the field is actually present in the payload — a lister receives the returns card with counts and reasons and no money keys at all (RL-4 strips them server-side), and the card is laid out so those rows are absent rather than empty. · SIGNALS.item_id carries the eBay number when the account's Main Sheet knew it and the item's own TITLE when it did not (the Sales Analysis daily tabs carry no number — REALITY over §27). So it is echoed back to acknowledgeSignal verbatim but only shown as a number when it is one. · The one-tap actions are the server's own list (SIG_ACTIONS) and are never invented here; each opens the screen that owns that job. A label this build has no screen for renders as a step to do, not as a button that does nothing. Performance: one mySignals payload feeds the home pins and this view, cached for a minute; the cards are read …

Engine actions: itemImages

Google-side actions: acknowledgeAllSignals, acknowledgeSignal, clockIn, clockOut, myAttendance, mySignals

### Sales analysis — `dashboard`
File: `frontend/view-zz-sheetTruth.js` · Who: Management, Ops Head

view-zz-sheetTruth.js — 2 Sept, the owner's law: EVERY money number follows the Sales Analysis sheets' own columns. This file re-registers three pages on that law (it sorts last, so these replace the older registrations): · Sales analysis — full range control (today/yesterday/7/30/60/90, this/last week, this/last month, custom), the four profit strips, the sheet's charts, a per-account ledger, item-by-item P&L grouped from the day rows themselves. · VAT breakdown — the sheet's five VAT columns per account, S = C − G − J − M − Q. · Daily report — any single day, per account, the day tabs' own columns. Sources: pageMetrics.MONEY_BY_ACCOUNT + sheetItems (both read the D1 mirror of the books).

Engine actions: pageMetrics, sheetItems

### Departments — `deptBoard` (not listed in the sidebar)
File: `frontend/view-truthDesk.js` · Who: Management, Ops Head, Team Lead, Sales Operations

view-truthDesk.js — TRUTH v2 WO-02: Pending approvals + Management desk + Departments merged into ONE Management desk with three tabs. Loads after view-deptBoard.js / view-mgmtDesk.js / view-tasks.js (alphabetical build), so these registrations replace theirs; old loaders are deleted at Phase 6 (R9). Waiting on you — every approval type in one list, oldest first, decided inline. Queues — each tile is the count of the list it opens (TILE_EQUALS_LIST). Departments — the D1 register (deptPendingEngine → metricDeptTasks), verified 15-min against an independently written SQL GROUP BY (TASKS_OPEN_BY_DEPT on Truth Check).

Engine actions: deptPendingEngine, mgmtPendingEngine

Google-side actions: approveTask, huntQueue, listDesk, mgmtPendingAS, mgmtRejectDecide, pendingApprovals, returnTask, taskAdmin

### Feedback — `feedback`
File: `frontend/view-feedback.js` · Who: Management, Ops Head, CS, Team Lead

view-feedback.js — review 4: the Feedback dashboard. Every account's Seller Hub card (score + positive %), positive/neutral/negative for today · yesterday · 30 days, and the full detail of every negative — with letters already sent to management + CS on arrival.

Engine actions: feedbackBoard

### Go-live desk — `goLive`
File: `frontend/view-goLive.js` · Who: Team Lead, Listing Manager, Management, Ops Head, CS

view-goLive.js — R8-3e: the go-live desk. Drafts a lister left behind (R7-4 @LFLAG@ draft) arrive here; the Team Lead / Husnain / Management opens the eBay draft, publishes it, and enters the Item ID right on this screen — the same §8 chain as My listings. Or sends it back to the lister with a note. Backend: myListingWork · enterItemId · listerNeedInfo-style return (taskReturnToLister via listerDraft's owner move is not needed — we reassign by returning).

Engine actions: listingCorrectionRaise, listingPipeline

Google-side actions: enterItemId, goLiveDelete, goLiveDrafts, goLiveReturn, myListingWork

### Hunting dashboard & intelligence — `huntDesk`
File: `frontend/view-huntDesk.js` · Who: Product Hunter, Management, Ops Head, Team Lead

view-huntDesk.js — R8-2: the Product Hunting dashboard (Irfan and every hunter, plus a fleet view for Management/Team Lead). Backend: huntDesk · huntReasons · huntReasonAdd (AS) + missing-link tasks arrive as normal tasks. Design: docs/R8-DESIGN.md §2. 24 Dec 2026 (owner: "My desk, the AliExpress API tab and Criteria are for management; the hunters see Opportunities, New & selling, Deep research, Seasons, Keywords, Watchers and Outcomes & KPIs"): the My desk box is drawn for Management, Ops Head and Team Lead only. A hunter's own revisions and supplier-link requests still reach them: the nav badge stays, and a strip above the tabs names what waits and opens it.


Google-side actions: huntDesk

### Hunting intelligence — `huntIntel` (not listed in the sidebar)
File: `frontend/view-huntIntel.js` · Who: Product Hunter, Team Lead, Ops Head, Management

view-huntIntel.js — M98M Hunting Intelligence (19 Dec 2026, owner: "build the system in the portal, robust, second to none"). The hunters' 38-point list as one page: an eBay market scanner that runs by itself (Browse API, the engine's own budget), a sold-count tracker that turns listings into real velocities, a 1–100 AI Opportunity Score under two presets (General / Strict), supplier matching from the fleet and the office-PC reader, watchers (stock, search changes, seasonal calendar, bundles), the outcome loop (what our hunted listings actually sold) and the hunters' four KPIs. 24 Dec 2026 (owner: "revamp the whole page — a state-of-the-art hunter's page; sorting on every column; the supplier must be the IDENTICAL product, found by picture; the profit must equal the company calculator; target the drop shippers, 30 sold in 15 days or 60 in 30; stronger seasons, keywords first; the API, Criteria and My desk tabs are for management"): every list sorts by a click on its heading, Opportunities opens on the drop-ship winners, each row shows the eBay photo beside the supplier's photo with what the match is, the profit is the calculator's own sum (and opens it pre-filled), a Sellers tab follows the drop-ship stores, and the Seasons tab counts down to the UK selling dates. Engine: hiBoard · hiWinners · hiCandidate · hiKeywordAdd · hiKeywordSet · hiDecide · hiRulesSave · hiKpis · hiWatchers · hiOutcomeBoard · hiSellers · hiSellerSet · hiSeasons · hiRunNow.

Engine actions: hiBoard, hiCandidate, hiDecide, hiFresh, hiKeywordAdd, hiKeywordSet, hiKpis, hiOutcomeBoard, hiResearch, hiRulesSave, hiRunNow, hiSeasons, hiSellerSet, hiSellers, hiTpGet, hiWatchers, hiWinners

Google-side actions: huntDesk

### Hunt approvals — `huntQueue`
File: `frontend/view-hunting.js` · Who: Management, Ops Head, Team Lead

view-hunting.js — §8.1 the 33-column hunt · §4.2 the hunter's own calculator · §8/§4.3 the gate. Views: hunting (Product hunting) · huntQueue (Hunt approvals). Backend: submitHunt · myHunts · huntQueue · decideHunt · calcProjectedProfit.

Engine actions: hiDecide, hiScorecards, hiTimeMark, huntAutofill, huntAutofillJob, huntDecideMark, listingLoad, policyArchive, policyCheck

Google-side actions: accountList, approvedArchive, assignableStaff, calcProjectedProfit, decideHunt, huntDuplicateCheck, huntQueue, myHunts, reviseHunt, submitHunt

### Hunt records — `huntRecords`
File: `frontend/view-huntRecords.js` · Who: Product Hunter, Team Lead, Ops Head, Management, Order Processor, Advertising Manager, Listing Manager, Sales Operations, Item Lister

view-huntRecords.js — the hunting archive (26 Aug, owner). "Hunting gets three pages: Products not approved · Approved · Pending approval, each with archive access." Three tabs over the whole HUNTING_DB, by outcome, newest first — so a hunter can see what was approved, read every rejection reason before hunting the next product, and check what is still in the pipeline. Read-only: this page decides nothing (reviewers still decide on Hunt approvals). Backend: huntRecords (status = pending | approved | not approved). Profit/PII stripped per role server-side.

Engine actions: listingLoad

Google-side actions: huntRecords

### Revision returns — `huntRevised`
File: `frontend/view-hunting.js` · Who: Management, Ops Head, Team Lead

view-hunting.js — §8.1 the 33-column hunt · §4.2 the hunter's own calculator · §8/§4.3 the gate. Views: hunting (Product hunting) · huntQueue (Hunt approvals). Backend: submitHunt · myHunts · huntQueue · decideHunt · calcProjectedProfit.

Engine actions: hiDecide, hiScorecards, hiTimeMark, huntAutofill, huntAutofillJob, huntDecideMark, listingLoad, policyArchive, policyCheck

Google-side actions: accountList, approvedArchive, assignableStaff, calcProjectedProfit, decideHunt, huntDuplicateCheck, huntQueue, myHunts, reviseHunt, submitHunt

### Revisions — `huntRevisions`
File: `frontend/view-huntRevisions.js` · Who: Product Hunter

view-huntRevisions.js — the dedicated Revisions worklist (9 Sept, owner: "make a proper separate page for this hunting"). Hunts Management sent back for revision, each showing the REASON to fix and a one-click Revise that opens it straight in the hunting form. A Product Hunter sees their own; Management / Ops Head / Team Lead see everyone's as an oversight worklist. Before this, REVISION REQUIRED hunts had no home — only a button buried in "My hunts" — so a hunter with a backlog (Irfan: 7 stuck) could not see at a glance what needed fixing. Read + hand-off only; the revision itself is saved by reviseHunt from the hunting form.

Engine actions: allTasksEngine

Google-side actions: huntQueue, myHunts, myTasks

### Product hunting — `hunting`
File: `frontend/view-hunting.js` · Who: Product Hunter, Team Lead, Ops Head, Management, Order Processor

view-hunting.js — §8.1 the 33-column hunt · §4.2 the hunter's own calculator · §8/§4.3 the gate. Views: hunting (Product hunting) · huntQueue (Hunt approvals). Backend: submitHunt · myHunts · huntQueue · decideHunt · calcProjectedProfit.

Engine actions: hiDecide, hiScorecards, hiTimeMark, huntAutofill, huntAutofillJob, huntDecideMark, listingLoad, policyArchive, policyCheck

Google-side actions: accountList, approvedArchive, assignableStaff, calcProjectedProfit, decideHunt, huntDuplicateCheck, huntQueue, myHunts, reviseHunt, submitHunt

### Product hunting 2 — `hunting2`
File: `frontend/view-hunting2.js` · Who: Product Hunter, Team Lead, Ops Head, Management, Order Processor

view-hunting2.js — PRODUCT HUNTING 2 (20 Dec 2026, owner: "build it separately as Product hunting 2 and play in it; the old page stays untouched until every parameter is confirmed, then the previous version goes"). Same 33-column hunt + the v2 auto-fill: Terapeak 30 d / 90 d / 2 y with engine-drawn graphs, blue source chips under every filled box, Clear, no Zik. Views: hunting2 (Product hunting 2) only — Hunt approvals and the revised list stay registered by view-hunting.js (here they go to a shadow object so nothing registers twice). Backend: submitHunt · myHunts · huntQueue · decideHunt · calcProjectedProfit.

Engine actions: hiDecide, hiScorecards, hiTimeMark, huntAutofill, huntAutofillJob, huntDecideMark, listingLoad, policyArchive, policyCheck

Google-side actions: accountList, approvedArchive, assignableStaff, calcProjectedProfit, decideHunt, huntDuplicateCheck, huntQueue, myHunts, reviseHunt, submitHunt

### Idea box — `ideaBox`
File: `frontend/view-ideaBox.js` · Who: everyone

view-ideaBox.js — R8-11 (Hasib 25 Aug): "if any staff want to give a new product hunting idea, give this bar to everyone, keep record of that". Every approved person can send an idea; the record is permanent, the author is credited, and hunters/Management move it through NEW → PICKED UP → HUNTED / NOT NOW. Backend: ideaSubmit · ideaList · ideaDecide (AS).


Google-side actions: ideaDecide, ideaList, ideaSubmit

### Inbox — `inbox`
File: `frontend/view-truthInbox.js` · Who: everyone

view-truthInbox.js — TRUTH v2 WO-12: the staff inbox rebuilt on D1 (engine inboxThreads / inboxThread / inboxSend / inboxPoll). Registers ONLY when TRUTH_FLAGS.inbox === 'live'; until the flip the old sheet inbox keeps the page. Loads after view-inbox.js so the live registration replaces it. Optimistic send, 30-message pages, 30-second delta polling — no full reloads, ever. A thread is readable only by its two participants (server-enforced).

Engine actions: inboxPeople, inboxPoll, inboxSend, inboxThread, inboxThreads

### All instructions — `instructions`
File: `frontend/view-instructions.js` · Who: everyone

view-instructions.js — ALL INSTRUCTIONS (owner, 21 December 2026). "Build a new page inside the portal titled All Instructions, holding every rule and regulation that plays behind each of the pages in my sidebar. Give me the whole detail as workflow graphs and, separately, as bullet points — I must be able to read it either way. The workflow must be simple enough for a fifteen-year-old, nothing confusing, and kept up to date as we change the system." Then, the same evening: "study every title in the sidebar and reflect their rules in here too", and "the presentation is third class — make it crisp, beautiful, modern, easy on the eye". So: seventy entries, one per sidebar title, and a presentation built for reading — a department rail with counts, a search that looks inside every rule, and a workflow drawn as a lit spine with numbered stations rather than a stack of boxes. No engine call: the rules are written here, so the page opens instantly and still works when a feed is down. The "Rebuild the system" chapters are read from blueprint/blueprint.json, which the build writes. Each entry carries the date it was last checked against the code. THE LAW FOR WHOEVER COMES NEXT (also in CLAUDE.md at the repo root): when a rule, a timing, a threshold or a page changes, the matching entry in SECTIONS changes in the same commit and its `checked` date moves. A rule that runs and is not written here is a rule nobody can follow. CSS prefix `ix-` (shared-view-file law).

Engine actions: accountHealth, activeListings, adtoolListingRevisions, adtoolOverview, adtoolPeak, csDesk, itemRisk, listingCorrections, ordersBoard, supplierDesk

Google-side actions: approvedArchive, dashboard, huntDesk, huntQueue, huntRecords, listDesk, revisionDesk

### Product Returns — `itemRisk`
File: `frontend/view-itemRisk.js` · Who: Management, Ops Head, CS, Team Lead, Product Hunter, Order Processor

view-itemRisk.js — review 3: "a proper return dashboard, item to item … same with item not received … same with late orders". Three boards on one screen, every product folded across accounts by title (a duplicated listing carries a different id per shop), windows today · yesterday · 7d · 30d · all time, reasons inline, and the management decision alerts (>5 returns, >5 INR, >10 late-tracking orders) pinned red at the top.

Engine actions: itemRisk, itemRiskAck

### Keyword approvals — `keywordApprovals`
File: `frontend/view-cpc.js` · Who: Advertising Manager, Management

view-cpc.js — §8.3 CPC RESEARCH WORKSPACE + the §8 / §8.0b KEYWORD APPROVAL LOOP. Views: cpc (CPC research, the lister's workspace) · keywordApprovals (Zain's queue). Backend: cpcWorkspace · submitCpcResearch · approveKeywords · returnKeywords · competitorList (plus myTasks / pendingApprovals from Tasks.gs, which are the only task lists that exist).


Google-side actions: approveKeywords, competitorList, cpcWorkspace, myTasks, pendingApprovals, returnKeywords, submitCpcResearch

### Listing desk — `listDesk`
File: `frontend/view-listDesk.js` · Who: Item Lister, Listing Manager, Team Lead, Management, Ops Head

view-listDesk.js — R8-3a/3b/R8-8 + 23 Nov: the Listing desk. 23 Nov (owner): the desk is now lister-first — every lister's name across the top, click a name and EVERY task sitting with them opens with its status, click a task and the listing itself opens (the job card, the comment trail, the hunt it came from) with Take back (returns the item to Send to listers) and Delete task. That is how a listing stuck in someone's tasks is found, read and freed. Lister: own work + reject-back with a reason (unchanged). Backend: listDesk · listingLoad · listingTaskCard (engine) · huntTakeBack · goLiveDelete · listerRejectRequest (AS).

Engine actions: listingLoad, listingTaskCard

Google-side actions: assignableStaff, goLiveDelete, huntReasons, huntSendBackToHunter, huntTakeBack, listDesk, listerRejectRequest

### Assigned listings — `listing`
File: `frontend/view-listing.js` · Who: Item Lister, Listing Manager, Management

view-listing.js — §8.2 the lister's LIMITED workspace · §8 the Item ID gate · §8.0 the two-stage clock · §8.4 the revision loop. View: listing (My listings). Backend: myListingWork · enterItemId · createRevision · revisionRevisit. REALITY WINS: every column label here is the live 'UMAR- Selected Listing' header (21 cols, 'E-Bey Caluclator + £4', trailing spaces and embedded newlines) and the supplier columns are named as the live Central Main Sheet writes them ('Ali Express Link 1', 'Suuplier 2') — this screen only READS those names, so the typos stay. §4.2 / §8.2 / RL-4: nothing on this screen is profit, ROI or analysis — the payload the server sends has no such field, and nothing here derives one from Source Price and the calculator.


Google-side actions: createRevision, enterItemId, listerClearFlag, listerDraft, listerNeedInfo, listerNeedTime, myListingWork, revisionRevisit

### Listings archive — `listingArchive`
File: `frontend/view-listingArchive.js` · Who: Item Lister, Listing Manager, Team Lead, Ops Head, Management

view-listingArchive.js — 30 Aug (owner): "history of listings they have done with a proper separate page of their archive." 11 Sept (owner): "start showing … all previous listings archive to product listers as well" + "show whole archive of all product listers to every product lister collectively" — the page is now the TEAM archive: every completed listing job and revision by every lister, newest first, with who did it, served to every lister. Feed: engine listingArchive (tasks mirror, §8.2-stripped); falls back to the old own-work myListingWork feed if the engine is unreachable. A Mine chip narrows to your own rows.

Engine actions: listingArchiveEngine, listingArchiveRow

Google-side actions: myListingWork

### Listing corrections — `listingCorrections`
File: `frontend/view-listingCorrections.js` · Who: Item Lister

view-listingCorrections.js — Listing corrections (26 Nov, owner: "I am sending listings back to the listers to update them, but they cannot send them back — make a listing correction page; in the management portal show every lister's listings that need correction, in a lister's own portal show him the ones that need correcting again"). ONE feed (engine listingCorrections) judges which new-listing tasks still need correcting: the sheet's own "returned:" notes (the go-live desk's Send back) and the notes management raises from any task card or from here. A correction stays open until the lister hands the corrected draft back (Leave in draft / Resend here), the listing is submitted or live, or management marks it fixed. A lister sees his own and resends from the row; management and the listing leads see every lister's, grouped, with Send back again and Mark fixed. Nothing here writes the tasks sheet.

Engine actions: listingCorrectionRaise, listingCorrectionResolve, listingCorrections

Google-side actions: goLiveReturn, listerDraft

### Listing decisions — `listingDecisions`
File: `frontend/view-listingDecisions.js` · Who: Management, Ops Head, Team Lead, Listing Manager, Item Lister

view-listingDecisions.js — Listing decisions. The 7-day zero-sale board (Hasib item 12, 3 Sept) and the 14-day review were RETIRED on 20 Dec 2026 under the owner's PPC Automation rules; what remains is the 20-day final desk below (the listing ladder), unchanged.

Engine actions: ladderFinal, ladderFinalQueue, ladderHistory

### Live listings — `liveSplit`
File: `frontend/view-truthAds.js` · Who: Management, Ops Head, Team Lead, Advertising Manager, Listing Manager, Item Lister

view-truthAds.js — TRUTH v2 WO-08: the three advertising pages rebuilt on ONE definition of "live" (the adsTruth action / metricAds in the engine). Loads after view-advertising.js, view-campaignWatch.js and view-liveSplit.js (alphabetical build), so these registrations replace theirs; the old code paths go at Phase 6 cleanup. · Live listings — four tiles that partition ACTIVE exactly (CPC only / General only / Both / No campaign) + the invariant printed on the page. · Campaign watch — per-listing membership chips wearing eBay's own state (LIVE, AD PAUSED, CAMPAIGN PAUSED, ARCHIVED, LISTING ENDED) and a ✕ pause for CPC memberships. · Wrong advertising — MULTI_RUNNING and NO_CAMPAIGN from the register, not a sheet tab.

Engine actions: adsPauseListing, adsTruth

### Marketing — `marketing`
File: `frontend/view-marketing.js` · Who: Management, Ops Head, Advertising Manager

view-marketing.js — review 4: the Marketing dashboard. Every sale event on every account (name, dates, status, discount, member count), coverage of the "sale on every single item" rule, the 14-day-eligible list, and the ending-soon warnings. Management/Ops/Advertising.

Engine actions: marketingBoard, promoMembers

### Management desk — `mgmtDesk`
File: `frontend/view-truthDesk.js` · Who: Management, Ops Head, Team Lead

view-truthDesk.js — TRUTH v2 WO-02: Pending approvals + Management desk + Departments merged into ONE Management desk with three tabs. Loads after view-deptBoard.js / view-mgmtDesk.js / view-tasks.js (alphabetical build), so these registrations replace theirs; old loaders are deleted at Phase 6 (R9). Waiting on you — every approval type in one list, oldest first, decided inline. Queues — each tile is the count of the list it opens (TILE_EQUALS_LIST). Departments — the D1 register (deptPendingEngine → metricDeptTasks), verified 15-min against an independently written SQL GROUP BY (TASKS_OPEN_BY_DEPT on Truth Check).

Engine actions: deptPendingEngine, mgmtPendingEngine

Google-side actions: approveTask, huntQueue, listDesk, mgmtPendingAS, mgmtRejectDecide, pendingApprovals, returnTask, taskAdmin

### Notifications — `notifications` (not listed in the sidebar)
File: `frontend/view-zz-notifications.js` · Who: everyone

view-zz-notifications.js — 2 Sept (owner): system notifications get their OWN surface, big and clear like the Signals cards; the Inbox stays for people's messages only. The bell opens this page for every role. Data: the same poll feed the whole portal already runs, letters marked read with the existing markNotifRead action.

Engine actions: notifMarkRead, pollEngine

### Order processing — `orderProcessing`
File: `frontend/view-orderProcessing.js` · Who: Management, Ops Head, Team Lead, Order Processor

view-orderProcessing.js — ORDER PROCESSING (owner, 20 Dec 2026): "ek pura naya page — mere orders proceed ho gaye hain ya nahi; jiska AliExpress cost aur order number add ho gaya wo proceed, jiska nahi wo not processed; day to day; jiska link nahi aaya; koi error — har 5 minute update." One UK day of orders (the day tabs hold UK days), each judged by the owner's 12 Oct rule: bought = the AliExpress COST and the AliExpress ORDER NUMBER are both written on it. The engine (ordersProcessing) reads the day tab's mirror first and eBay's order list behind it, so the page shows what the processors have actually written, not what eBay thinks. Hero count, one card per account, the buckets as buttons that filter the table, a 14-day strip for the day-to-day read, and every row with a one-word state. Two-minute poll on today only (21 Dec); a past day is history. 22 Dec 2026 (owner): the AliExpress cost stands beside every count (hero, account cards, tiles, day strip) and grows with it: it is the cost of exactly the orders counted as processed. CSS prefix `op-` (shared-view-file law).

Engine actions: ordersProcessing

### Today's orders — `orders`
File: `frontend/view-orders.js` · Who: Order Processor, Management, Ops Head, Team Lead, CS

view-orders.js — §10.1 the processor's daily order workspace · §10.2 the dispatch dashboard. Views: orders (Today's orders) · dispatch (Dispatch). Backend: todayOrders · recordPurchase · recordTracking · dispatchDashboard · accountList. REALITY WINS over the spec on every label here, because Orders.gs keys the payload by the live workbook's own headers: · §10.1 writes 'Order number (eBay)' and 'Order Number (AliExpress)'. The live tabs carry 'Order number' (col B) and 'Order Number' (col M) — same letters, different case, no qualifiers. Both spellings are printed as the sheet has them and told apart by a hint, never by renaming a column the staff read every day. · 'Ali Express Link' is two words on the sheet; 'Cost ', 'Image Link ' carry trailing spaces on wide tabs and none on narrow ones. The server already emits one canonical key per field, so this file addresses those keys and prints the header words as the team knows them. · The Post-to block floats across 14 column positions and is missing from 7 tabs entirely — so no address field is ever assumed present; each one renders only when the payload carries it. · REPLACEMENT has no 'New Ali Link' column, so that field is drawn from `writable`, never hardcoded. §4.2 / RL-4: 'Order Earning' and every buyer address field are decided SERVER-side. This screen renders what arrives and derives nothing — there is no client-side profit or PII rule here to get wrong, and no field is ever merely hidden by CSS. RL-3: sheet cells are buyer-authored text. Everything goes through esc(); links render only through safeUrl().

Engine actions: courierList, itemImages, orderAddAliLink, orderFastRecord, orderFind, orderPrefill, orderPushTracking, ordersLive

Google-side actions: accountList, todayOrders

### All orders — `ordersBoard`
File: `frontend/view-ordersBoard.js` · Who: Order Processor, Management, Ops Head, Team Lead, CS

view-ordersBoard.js — Hasib's item 2 (19 Aug review): eBay's own order-status dropdown as a screen. Every bucket counted across ALL dates from the statusRefresh-converged Engine truth — not day tabs. 'Archived' holds the old orders eBay has no dispatch record for: dispatched and delivered in the real world, but never tracked on eBay — history, never LATE NOW. R5 (21 Aug): the 'Needs processing' bucket — orders with no AliExpress order placed yet (the hourly sheet sweep + the portal's own add box feed the truth) — and the one-tap copy button for the AliExpress order number, which is what tracking gets pulled with.

Engine actions: oosReport, ordersBoard

Google-side actions: accountList

### Business overview — `overview`
File: `frontend/view-overview.js` · Who: Management, Ops Head

view-overview.js — THE Management Business overview, rebuilt to Hasib's own pixel reference (docs/reference-v2/m98m-management-overview.html): date engine with presets + custom range, alert strip, collective KPI hero, today/yesterday strips, the live-listings table with search, the profitability split (chart + account ranking + mini tiles), advertising with the ROAS gauge, returns & cases, and the account-health grid. Every number is served by a live feed (Engine reads); the two sections whose feeds are not wired yet (staff, SOPs) say so in the reference's own style instead of showing invented numbers. Management/Ops only.

Engine actions: accountHealth, activeListings, adtoolItemCampaigns, bizExtras, bizSalesSeries, csDesk, dailyReport, fundsSummary, itemPnl, mgmtOverview, mgmtPulse, ordersBoard, ordersPulse, pageMetrics

Google-side actions: accountList, teamPerformance

### Live listings — `overviewExtras`
File: `frontend/view-overview.js` · Who: Management, Ops Head

view-overview.js — THE Management Business overview, rebuilt to Hasib's own pixel reference (docs/reference-v2/m98m-management-overview.html): date engine with presets + custom range, alert strip, collective KPI hero, today/yesterday strips, the live-listings table with search, the profitability split (chart + account ranking + mini tiles), advertising with the ROAS gauge, returns & cases, and the account-health grid. Every number is served by a live feed (Engine reads); the two sections whose feeds are not wired yet (staff, SOPs) say so in the reference's own style instead of showing invented numbers. Management/Ops only.

Engine actions: accountHealth, activeListings, adtoolItemCampaigns, bizExtras, bizSalesSeries, csDesk, dailyReport, fundsSummary, itemPnl, mgmtOverview, mgmtPulse, ordersBoard, ordersPulse, pageMetrics

Google-side actions: accountList, teamPerformance

### Pipeline — `pipeline`
File: `frontend/view-pipeline.js` · Who: Management, Ops Head, Team Lead, Listing Manager

view-pipeline.js — §8 THE PRODUCT PIPELINE as one board, and §8.0 as its clock. View: pipeline (Hunted · Approved · Listing · CPC research · Live + campaign · Revision). Backend (read-only): huntQueue · myListingWork · potentialCpcQueue · connectionHealth. Nothing on this screen writes. A card is a door to the screen that owns the work.


Google-side actions: connectionHealth, huntQueue, myListingWork, potentialCpcQueue

### Potential CPC — `potentialCpc`
File: `frontend/view-potential-cpc.js` · Who: Advertising Manager, Management, Ops Head, Team Lead

view-potential-cpc.js — §9 POTENTIAL CPC LISTINGS (Advertising nominates → Management decides). View: potentialCpc. Backend: myPotentialCpc · submitPotentialCpc · potentialCpcQueue · decidePotentialCpc · switchPotentialCpcCampaign. 28 Oct 2026, the owner's Change Spec: "Potential CPC (self-filling: 15+ completed orders ever, not on CPC now, no CPC in last 3 days)". The engine fills that list itself and it sits at the TOP of this page, above the hand-written flow, which is kept exactly as it was: the list is a shortlist to nominate from, not a replacement for the nomination. The rule and its numbers are printed from the answer's own `rules`, never typed in here, so the page cannot drift from what the engine does. Engine action for that block: adtoolPotentialCpc. Its own class prefix: .pca-

Engine actions: adtoolPotentialCpc

Google-side actions: decidePotentialCpc, myPotentialCpc, potentialCpcQueue, submitPotentialCpc, switchPotentialCpcCampaign

### Price revision — `priceDesk`
File: `frontend/view-priceDesk.js` · Who: Management, Ops Head, Pricing, Team Lead

view-priceDesk.js — Price revision (31 Oct, Zaid's brief: "every single product running in the system — calculate its profit the way the calculator does, identify what needs revising, give me revise / don't revise / end per item, item-ID search with the AliExpress cost and the order link, and tier the supplier's price moves 10p / 20p / 30p / 50p / £1 with a formal assessment"). Owner, same day, "two rules": a NEUTRAL view with no CPC at all — does the price itself meet the minimum profit criterion (whether to run CPC is his call afterwards) — and a WITH-ADS view that charges the last 14 days' advertising per unit. One engine read (priceRevisionBoard) judges every ACTIVE listing both ways at the price buyers actually paid; priceItemDetail is the item-ID search; a verdict goes to Apps Script's decisionAct (the listing task, exactly as Listing decisions raises it) and is recorded by priceDecide, which also settles the item's open supplier alert. Roles: Management, Ops Head, Pricing — per-unit profit sits on every row, so Team Lead stays out.

Engine actions: priceAck, priceDecide, priceItemDetail, priceRevisionBoard

Google-side actions: decisionAct

### Product sourcing & profit — `productSourcing`
File: `frontend/view-productSourcing.js` · Who: Management, Ops Head, Pricing

view-productSourcing.js — "Product sourcing & profit" (owner, 2 Nov 2026: "make a page in portal that is entirely based on product sourcing & profitability — a page which takes item id and shows all this data"). One listing, one screen, two questions: WHERE DO WE BUY IT and WHAT DOES IT EARN. Everything here is already known to the engine — it is answered by the single priceItemDetail read the Price revision card uses — but there it is a panel inside a decision queue. This is the page you open when somebody says an item number out loud. The item travels in the hash (#productSourcing/<item id>), the way Product history does, so a tab keeps its own listing and a link can be pasted to a colleague. Roles match the data: profit per unit is on this page, so it is Management / Ops Head / Pricing, the same gate priceItemDetail enforces server-side — the page cannot show more than the engine will hand over.

Engine actions: priceItemDetail

### Product profitability — `profitability` (not listed in the sidebar)
File: `frontend/view-profitability.js` · Who: Management, Ops Head, Pricing, Advertising Manager

view-profitability.js — Product profitability (1 Oct, owner): "the profit of every item working in the system — current profit, is it in a sale event, profit after the sale event, which prices need revising … along with the margin show the avg CPC cost per order of the last 7 days, the advertising status and the campaign." The price-revision rules stay the benchmark (profit under £1 a unit or CPC over £2.10 a unit → revise; a loss after ads → stop; ads at 70% of the margin → cut the bid). The cost-rise desk (Price revisions) keeps its own page; its open alerts are flagged here too. Backend: profitBoard (engine).

Engine actions: profitBoard

### Order rechecking — `recheck` (not listed in the sidebar)
File: `frontend/view-recheck.js` · Who: Order Processor, Management, Ops Head, Team Lead

view-recheck.js — §11.1/§11.2 the four-stage order recheck · §11.3 wrong orders. Views: recheck (Order rechecking) · wrongOrders (Wrong orders). Backend: recheckQueue · submitRecheck · logWrongOrder · wrongOrderCounters · accountList · assignableStaff. REALITY WINS, and this screen says so out loud instead of picking a side. §11.1 describes the checkpoints as 4 / 2 / 1 / 3 days; the live 2026 workbook's own two date columns differ by 4 / 6 / 7 / 11 days. Recheck.gs computes reference dates from CONFIG (seeded with the spec's meaning) and sends BOTH numbers on every row — config_offset_days and sheet_offset_days — so the offset band below prints the arithmetic the row in front of the processor actually follows, and flags the disagreement rather than hiding it. Every vocabulary on this screen arrives from the server, never from this file: STATUS dropdowns (status_options), the Rechecked By names (checker_options), and the per-account column headers (account_columns — rendered with their trailing spaces intact, because UK Second Check repeats the same eight accounts in a second block with different casing and only the exact string keeps the two blocks apart). This file is served from a public URL (RL-2/RL-9), so no staff name, no email and no account name is written into it — not in the code and not in these comments.

Engine actions: deliveryCheckpoints, recheckFeed, recheckNoteSave

Google-side actions: accountList, assignableStaff, logWrongOrder, recheckQueue, submitRecheck, wrongOrderCounters

### Refunds — `refunds`
File: `frontend/view-refunds.js` · Who: CS, Team Lead, Management, Ops Head, Order Processor, Sales Operations

view-refunds.js — the Refunds desk (1 Oct, owner). Two things on one page: · the request trail — a CS agent APPLIES (order, amount, reason, comment) → Management APPROVES or rejects → approval becomes the handler's task by itself → the handler RECORDS the eBay refund, which completes the task. Backend: refundRequestCreate · refundRequestDecide · refundRequestProcess · refundRequestList (sheet). · the money — every refund eBay actually paid back, date to date, account to account, this month against last, with the history of each one. Backend: refundsBoard (engine, Finances feed). This file is served from a public URL: no staff name, email or account name lives in it.

Engine actions: refundsBoard

Google-side actions: accountList, refundRequestCreate, refundRequestDecide, refundRequestList, refundRequestProcess

### Replacement orders — `replacements`
File: `frontend/view-replacements.js` · Who: CS, Team Lead, Management, Ops Head, Order Processor, Sales Operations

view-replacements.js — the Replacement orders desk (26 Aug, owner; lifecycle 1 Oct). CS, Team Lead, Management and Order Processors RAISE a replacement for any order with a preset reason (custom demands an explanation). Since 1 Oct the request goes to MANAGEMENT first: on approval the confirmed item lands on today's tab of that account's live order book, headed REPLACEMENT ORDER, and a task goes to the handling Order Processor, who records the AliExpress cost, the AliExpress order id and — once it ships — the tracking (added on eBay against the original order); the tracking completes the task. Everything stays on the archive. Rows arrive pre-filled from the button on Today's orders. Backend: replacementCreate · replacementDecide · replacementFulfil · replacementList. This file is public: no staff name or email lives in it.


Google-side actions: accountList, replacementCreate, replacementDecide, replacementFulfil, replacementList

### My reports — `reports`
File: `frontend/view-reports.js` · Who: everyone

§5 4-hourly reporting (2-hourly until 25 Sept) · §28.2 Daily Productivity Report · §25.4 the golden shift line. Backend actions: myCheckpoints, submitReport, reportsGrid. All labels (count fields, the value-addition prompt, the grid legend) come from the backend payload — never hardcoded here.


Google-side actions: myCheckpoints, reportsGrid, submitReport

### Reports grid — `reportsGrid`
File: `frontend/view-reports.js` · Who: Management, Ops Head, Team Lead

§5 4-hourly reporting (2-hourly until 25 Sept) · §28.2 Daily Productivity Report · §25.4 the golden shift line. Backend actions: myCheckpoints, submitReport, reportsGrid. All labels (count fields, the value-addition prompt, the grid legend) come from the backend payload — never hardcoded here.


Google-side actions: myCheckpoints, reportsGrid, submitReport

### Returns & INAD — `returns`
File: `frontend/view-cs.js` · Who: CS, Management, Ops Head

view-cs.js — §8.6 the 19-column Returns/Refunds case · §10.3 the Returns & INAD feed · §8.7 the live central data a case is costed against. Views: cs (Customer service) · returns (Returns & INAD). Backend: csCases · createCase · updateCase · returnsFeed · csLiveData. REALITY WINS over the spec on every label on this screen: · §8.6 prints the columns as 'CASE ID · Who's Card · eBay Order Number …'. The live tab ('HUSNIAN - Return Refunds ' — double space, trailing space) writes them ALL-CAPS and spells the third one 'E-BEY ORDER NUMBER'; its dropdowns carry 'ITEM NOT RECIEVED' and 'ACCPETED'. Those spellings are the vocabulary and are never corrected here. · Every dropdown on that tab repeats its own header as the first option (a Sheets export artifact — a prompt, not a value), so the header echo is dropped from each list below. · The 'EMAIL' column's own list is SIR HASIB / AMNA BABHI — the purchasing account that paid, not the buyer's email address. It is labelled as such and never presented as buyer contact. · The case tab spells the cost 'ALI EXPRESS COST'; the Central Main Sheet spells the same figure 'Aliexpress Cost'. The live strip reads one spelling and the form writes the other. · §15 has CS read AND annotate the Returns & INAD feed, but that tab is written by the order automation (Orders.gs returnsInad answers read_only), so nothing here writes to it: an annotation lands on the CS case that owns the return, in NOTE BY TEAM MEMBER via updateCase. §4.2 / RL-4: these two screens carry buyer PII and order-earning figures, which is why both are CS, Management and Ops Head only — the server strips them for every other role, and both screens say so in plain words where the person can see it.


Google-side actions: accountList, createCase, csCases, csLiveData, returnsFeed, updateCase

### 14-day review — `rev20` (not listed in the sidebar)
File: `frontend/view-rev20.js` · Who: Management, Ops Head, Advertising Manager, Team Lead, Listing Manager

view-rev20.js — the 14-DAY REVIEW desk (owner, 1 Oct: no sale in the 7 days after the 7-day revision → here AND on Management's Listing decisions desk — revise back to its lister with a deadline, or end it). Was the 20-DAYS REVISION desk (10 Sept): sales-triggered revisions. Day 10: fewer than 5 sales since go-live → here. Day 20: fewer than 5 more in the second window → here AGAIN and simultaneously on Management's Listing-decisions desk for the final call. Same decision machinery as the 72-hours page (keywords, comment, tiers) — the shared UI helpers live in view-rev72.js (window.LADDER_UI, resolved at runtime).

Engine actions: ladderDecide, ladderQueue

### 7-day revision — `rev72` (not listed in the sidebar)
File: `frontend/view-rev72.js` · Who: Management, Ops Head, Advertising Manager, Team Lead, Listing Manager, Item Lister

view-rev72.js — THE 7-DAY REVISION BOARD (owner, 14 Oct: "make the 7-day revision page with proper representation — the item lister will properly work there and he will have to add the status there, and management can see the update and status of the revision; when the item lister says it's done, revision done. Make this page self-explanatory.") One board, three people, one shared picture. Every listing that has reached 7 days since go-live appears once, at the step it is actually on, and the page states what that step means: 1 Decide the Advertising Manager reads the research and calls it: revise, or leave it 2 Revising the lister has the job — and posts a STATUS here as the work moves 3 Checking the lister has said it is done; Management approves or sends it back 4 Done approved — and that approval is what raises the campaign task Each person meets their own work first and the rest as context, so nobody has to be told where to look. The decision half still runs on ladderQueue/ladderDecide (and still exports window.LADDER_UI, which the 14-day page builds on); the lifecycle half reads revisionBoard and writes through revisionStatus and submitTask. No money appears anywhere on this page, which is why an Item Lister may read all of it.

Engine actions: ladderCall, ladderDecide, ladderQueue, ladderResearch, revisionBoard

Google-side actions: revisionStatus, submitTask

### Revision approval — `revApproval` (not listed in the sidebar)
File: `frontend/view-revApproval.js` · Who: Management, Ops Head

view-revApproval.js — REVISION APPROVAL, the Listings department's approval gate (9 Oct, owner: "when an item lister revises a listing with changes, it is sent to management for approval, and when management approves it, create the campaign task for the Advertising Manager"). Every submitted listing_revision across the team, oldest first, each showing WHAT the lister says they changed. Approve completes the revision AND the server raises (or rings) the campaign_set task for the Advertising Manager by itself — that rule lives in approveTask, not here, so it holds from every desk. Return sends it back to the lister with a note. Data: allTasksEngine (fast mirror). Writes: approveTask · returnTask (sheet, §8.0b). This file is served from a public URL (RL-2/RL-9): no staff name or email lives in it.

Engine actions: allTasksEngine

Google-side actions: approveTask, returnTask

### Revision desk — `revisionDesk`
File: `frontend/view-revisionDesk.js` · Who: Listing Manager, Item Lister, Team Lead, Ops Head, Management, Advertising Manager, CS, Order Processor, Sales Operations

view-revisionDesk.js — the Revision desk (28 Aug, owner): "listing revision creation tab connected with automated feature for listings to qualify for sales." One home for revisions: the AUTO-QUEUE (listings the nightly qualifier turned into tasks on its own — live 7+ days, no sales), the counts, and the raise form. The 72-hour archive stays on the rev72 page. Backend: revisionDesk · createTask(listing_revision) · assignableStaff.


Google-side actions: accountList, assignableStaff, createTask, revisionDesk

### Rota — `rota` (not listed in the sidebar)
File: `frontend/view-rota.js` · Who: Management, Ops Head

§26 — Rules & SOPs (the living company law) and §5 — the rota. Registers VIEWS.rules (everyone) and VIEWS.rota (Management / Ops Head).


Google-side actions: acknowledgeInstruction, acknowledgeRule, addInstruction, addRule, myRules, mySops, myTimetable, retireRule, rotaGrid, ruleAckGrid, setSchedule

### Rules & SOPs — `rules`
File: `frontend/view-rota.js` · Who: everyone

§26 — Rules & SOPs (the living company law) and §5 — the rota. Registers VIEWS.rules (everyone) and VIEWS.rota (Management / Ops Head).


Google-side actions: acknowledgeInstruction, acknowledgeRule, addInstruction, addRule, myRules, mySops, myTimetable, retireRule, rotaGrid, ruleAckGrid, setSchedule

### Sourcing links — `sourcing`
File: `frontend/view-sourcing.js` · Who: Management, Ops Head, Team Lead, Advertising Manager, CS, Order Processor

view-sourcing.js — R5 (21 Aug), Hasib: "make a separate dashboard page in sourcing links of the products … supplier 1, supplier 2, supplier 3 … order processors will receive pending tasks if there is not even a single link working for any item." Three supplier slots per ACTIVE listing. Links from the Main Sheet's supplier columns arrive via the Engine; links typed here live in the portal's own overrides table (a sheet push can never erase them) and win the merge. The Missing tab, sorted by 30-day sales, IS the Order Processors' task queue — the 09:00 UK letter points them at it every day it is not empty.

Engine actions: sourcingBoard, sourcingSave

Google-side actions: accountList

### Staff & accounts — `staffAdmin`
File: `frontend/view-staff.js` · Who: Management, Ops Head

Phase 6 — §4.1b staff lifecycle and §3/§6 accounts admin. The full version of VIEWS.staffAdmin: the approval queue · add a colleague directly · edit anyone · Remove (which deactivates) with the offboarding checklist and a one-click handover of their open work · the Removed staff archive · and the eBay accounts with their four sheet links and 4/4 connection health. This file registers the key 'staffAdmin' a second time. The build splices frontend/view-*.js in filename order (scripts/build.py), so view-staff.js lands after view-admin.js and this registration is the one the shell uses. Renaming either file changes which version ships. One pass: every read this screen needs is fired in the same tick so the shell batches it into a single request — Google's ~2.5s backend load is paid once, not five times. Every write then repaints from its own response and never asks the server a second question.

Engine actions: staffMirrorNow

Google-side actions: accountList, accountsAdmin, addStaff, approveUser, assignableStaff, deactivateStaff, listPending, reactivateStaff, reassignTasks, removedStaff, saveAccount, staffDirectory, updateStaff

### Staff performance — `staffPerformance`
File: `frontend/view-staffPerformance.js` · Who: Management, Ops Head, Team Lead

view-staffPerformance.js — Staff performance, rebuilt 10 Dec 2026 on the owner's verdict of the first cut ("daily as well as weekly; late arrivals, absences and sickness documents must be recorded; graphs at the bottom, behind a click; use the highest standard in the market"). The system in one line: a DAY LOG (who came, when, how late, who was absent and why, with the sick note or leave letter attached) + a WEEKLY REVIEW (Zaid's rubric as click boxes, with the week's attendance and the portal's own output figures beside it) + a PEOPLE file per person (score, trend, attendance record, documents, warnings and praise) + RECORDS (late register, absence register, documents, warnings) + CHARTS last, folded behind a click box. Score (0-100), the way serious small companies do it: three parts, each shown separately and combined with stated weights — Rubric (manager's judgement, 50%), Attendance (from the day log, 25%), Output (from the portal: tasks on time, reports filed, hunts approved — 25%). A missing part never drags the score down; the weights re-balance over what is known. Every answer is a click box, never a dropdown. Staff never see their own file. Backend: engine staffEvalBoard · staffEvalSave · staffDaySave · staffDocUpload · staffDocGet · staffNoteSave; the clock-ins come from the Apps Script attendanceGrid (the "Start office working" button).

Engine actions: staffDaySave, staffDocGet, staffDocUpload, staffEvalBoard, staffEvalSave, staffNoteSave

Google-side actions: attendanceGrid, evaluations

### Supplier sourcing — `supplierDesk`
File: `frontend/view-supplierDesk.js` · Who: Management, Ops Head, Pricing, Team Lead, Order Processor

view-supplierDesk.js — Supplier sourcing (27 Nov, owner): "a supplier sourcing page … every single eBay item's supplier data … search the item ID … show all three suppliers, how each is working, the main supplier and the cost of its previous orders … never compare the 120cm light's cost with the 80cm". One item number → its three suppliers with today's cost, every past order with the cost paid and which supplier it was bought from, the cost moves, and each VARIATION's own cost and verdict. The auto-reprice is shown in SHADOW: the price each variation would be set to, sent nowhere. A listing inside a running sale event is marked locked — eBay refuses the revision until a person takes it out of the event in Seller Hub. Without an item number the page is the board: live listings with no supplier anywhere, today's 30p+ cost moves, accounts whose order book feeds no costs. Every figure comes from the same engine read as the Price revision item card.

Engine actions: sourcingSave, supplierDesk

### My tasks — `tasks`
File: `frontend/view-tasks.js` · Who: everyone

view-tasks.js — §7 TASKS + §8.0b UNIVERSAL APPROVAL GATE. Views: tasks (My tasks) · approvals (Pending approvals). Backend: myTasks · createTask · startTask · submitTask · pendingApprovals · approveTask · returnTask.

Engine actions: allTasksEngine, ladderPark, listingCorrectionRaise, listingCorrections, tasksMirrorPurge

Google-side actions: approveTask, assignableStaff, createTask, goLiveReturn, huntReasons, listerClearFlag, listerDraft, listerNeedInfo, listerNeedTime, listerRejectRequest, myTasks, pendingApprovals, returnTask, startTask, submitTask, taskAdmin, taskAdminBulk

### Tools — `tools`
File: `frontend/view-tools.js` · Who: everyone

view-tools.js — §17 step 11 · §15 · RL-8: the secure home of the four embedded HTML tools. View: tools (Tools). Backend: toolManifest · toolHtml. The backend decides which tools this caller may open — actionToolManifest_ omits a tool the role may not open rather than disabling it, so this screen renders whatever arrives and never filters by role itself. Nothing here knows a Drive id, a URL or a path: the HTML arrives inside the authenticated response and is written straight into a frame (RL-9). REALITY WINS (the four files, read 8 Aug 2026): the titles come from the backend, but each card's one-line description is the tool's OWN strapline copied out of its <body> — the Listing Tool calls itself 'eBay Listing Generator Premium 1.0' in its <title> while the company calls it the M98M Listing Tool, and the recovery agent is filed as v1_0 but titles itself v1.2. Embeds.gs already settled both; this file just never contradicts it.

Engine actions: toolStateLoad, toolStateSave

Google-side actions: toolHtml, toolManifest

### eBay Live Tracking — `tracking`
File: `frontend/view-tracking.js` · Who: Order Processor, Management, Ops Head, Team Lead, Customer Service, CS, Admin

view-tracking.js — Orders · Tracking (owner, 2–4 Dec 2026). "Build a Tracking page: the day's orders, how many left China, arrived in the UK, are with the national courier, the local courier, out for delivery, delivered, refused — each and every detail in boxes. Days as 13 days … 1 day (1 day = today's orders, 13 days = the orders placed thirteen days ago), rolling forward each midnight; spans of 15, 20, 25, 30 days and a custom span; the account-by- account table with the days above it; the books are the basis — every order and its tracking is in each account's order processing book; no 'late', no 'any issue' — say where the parcel is on its day." 4 Dec (owner): "press a day and under it show me everything — the delivered with all their trackings, the ones in the UK, in China, customs stuck, each under its own heading, collective and account by account. A yellow row (or, since 16 Dec 2026, an orange one the Engine accepted) in the book is a cancelled order: take it out. The day's total must be absolute: tally it with eBay through the API. Delivered is what YOU confirm from the tracking, not what the sheet says. Add a 20:00 read. Make it presentable — charts, like the overview pages." The page is the team's ORDER CHECK SHEET done by the engine. The books' day tabs (Pakistan-clock days) are mirrored into the engine every 15 minutes (row colours included); the engine reads the global tracking for every number five times a day until the parcel is delivered; this page counts what it found, by order day and by account, and tallies the book against eBay's own order list. Everything is a box the reader presses. Nothing is listed until a box is pressed; pressing a lit box puts the list away. Every figure comes from one engine answer (trackingBoard); nothing is added up in this …

Engine actions: supplierAltPick, supplierProblems, trackingBoard, trackingListingSpeed, trackingNotifySend, trackingNotifyTemplates, trackingReplyOptions, trackingReplyTplSave

### Traffic — `traffic`
File: `frontend/view-traffic.js` · Who: Management, Ops Head, Team Lead, Advertising Manager

view-traffic.js — Hasib item 11: the account traffic dashboard, from eBay's own Traffic Report. Per-account per-day series, 7/30-day totals, listing drilldown — his Seller Hub traffic screen, inside the portal.

Engine actions: trafficBoard

Google-side actions: accountList

### Truth Check — `truthCheck`
File: `frontend/view-truthCheck.js` · Who: Management, Ops Head

view-truthCheck.js — TRUTH v2 §6.5: the independent verifier's page. Management only. Path A (what pages show) vs Path B (separately written recompute) for every registered metric, the penny audit, and sync health — evidence, not claims.

Engine actions: runJobNow, truthBoard

### VAT breakdown — `vatBreakdown`
File: `frontend/view-zz-sheetTruth.js` · Who: Management, Ops Head

view-zz-sheetTruth.js — 2 Sept, the owner's law: EVERY money number follows the Sales Analysis sheets' own columns. This file re-registers three pages on that law (it sorts last, so these replace the older registrations): · Sales analysis — full range control (today/yesterday/7/30/60/90, this/last week, this/last month, custom), the four profit strips, the sheet's charts, a per-account ledger, item-by-item P&L grouped from the day rows themselves. · VAT breakdown — the sheet's five VAT columns per account, S = C − G − J − M − Q. · Daily report — any single day, per account, the day tabs' own columns. Sources: pageMetrics.MONEY_BY_ACCOUNT + sheetItems (both read the D1 mirror of the books).

Engine actions: pageMetrics, sheetItems

### Video revisions — `videoRev` (not listed in the sidebar)
File: `frontend/view-videoRev.js` · Who: Management, Ops Head, Advertising Manager, Team Lead, Listing Manager, Item Lister

view-videoRev.js — VIDEO PRODUCT REVISION (owner, 10 Sept): the Tier-2 second step. The Advertising Manager sends an item here; the lister adds a product video on the eBay listing itself and records the link — "to get that product running". Every recorded video is kept.

Engine actions: ladderQueue, ladderVideo, ladderVideoList

### Wrong orders — `wrongOrders` (not listed in the sidebar)
File: `frontend/view-recheck.js` · Who: Order Processor, Management, Ops Head, Team Lead

view-recheck.js — §11.1/§11.2 the four-stage order recheck · §11.3 wrong orders. Views: recheck (Order rechecking) · wrongOrders (Wrong orders). Backend: recheckQueue · submitRecheck · logWrongOrder · wrongOrderCounters · accountList · assignableStaff. REALITY WINS, and this screen says so out loud instead of picking a side. §11.1 describes the checkpoints as 4 / 2 / 1 / 3 days; the live 2026 workbook's own two date columns differ by 4 / 6 / 7 / 11 days. Recheck.gs computes reference dates from CONFIG (seeded with the spec's meaning) and sends BOTH numbers on every row — config_offset_days and sheet_offset_days — so the offset band below prints the arithmetic the row in front of the processor actually follows, and flags the disagreement rather than hiding it. Every vocabulary on this screen arrives from the server, never from this file: STATUS dropdowns (status_options), the Rechecked By names (checker_options), and the per-account column headers (account_columns — rendered with their trailing spaces intact, because UK Second Check repeats the same eight accounts in a second block with different casing and only the exact string keeps the two blocks apart). This file is served from a public URL (RL-2/RL-9), so no staff name, no email and no account name is written into it — not in the code and not in these comments.

Engine actions: deliveryCheckpoints, recheckFeed, recheckNoteSave

Google-side actions: accountList, assignableStaff, logWrongOrder, recheckQueue, submitRecheck, wrongOrderCounters


## Look and feel — the design tokens
```css
:root{
  --bg0:#10141F;
  --bg1:#1C2436;
  --panel:#171D2C;
  --panel-2:#1A2130;
  --gold-line:rgba(233,180,60,.16);
  --gold-line-hi:rgba(233,180,60,.45);
  --text:#F2F4F8;
  --text-2:#A7B0C0;
  --text-3:#6B7688;
  --gold-a:#F6D06B;
  --gold-b:#E9A93C;
  --gold-c:#B66F1F;
  --gold-ink:#241A06;
  --blue:#3D9BF0;
  --blue-2:#63B4FF;
  --blue-deep:#1F6FC0;
  --blue-soft:rgba(61,155,240,.12);
  --ok:#3FCF8E;
  --ok-soft:rgba(63,207,142,.14);
  --warn:#FF9F43;
  --warn-soft:rgba(255,159,67,.14);
  --bad:#F0605A;
  --bad-soft:rgba(240,96,90,.14);
  --radius:12px;
  --font:"Amazon Ember","Open Sans","Segoe UI",Arial,sans-serif;
  --mono:"JetBrains Mono",ui-monospace,Menlo,monospace;
  --glow-gold:0 6px 26px rgba(233,169,60,.14);
  --glow-blue:0 0 18px rgba(61,155,240,.35);
}
```

# Part G — Settings and constants

## Environment bindings the engine reads (names only)
`ADS_WRITE_LIVE`, `ALLOWED_ORIGIN`, `ANTHROPIC_API_KEY`, `AS_URL`, `AUTOMSG_LIVE`, `BACKUPS`, `CS_SHADOW_KEY`, `CS_WRITE_LIVE`, `DB`, `HOT`, `OFFICE_IP`, `SHEET_TRACKING_KEY`, `SUPPLIER_READER_KEY`, `TRACKING_KEY`, `TRACKING_LIVE`

## Switches and settings kept in the portal_config table (names)
`adtool_analyst`, `adtool_analyst_model`, `adtool_apply_live_`, `adtool_backfill`, `adtool_boost_campaign_`, `adtool_campaign_reread_at_`, `adtool_campaign_reread_item_`, `adtool_campaign_truth`, `adtool_campaign_watch_`, `adtool_campaign_watch_by_`, `adtool_campaign_watch_calls_`, `adtool_decision_basis`, `adtool_fixture_alerts`, `adtool_forecast_cursor`, `adtool_forecast_day`, `adtool_fresh_amber_min`, `adtool_fresh_red_min`, `adtool_intraday`, `adtool_job_newlist_paused`, `adtool_job_peakown`, `adtool_job_peakplan`, `adtool_job_peakswitch`, `adtool_job_pulse`, `adtool_job_videosweep`, `adtool_listing_ebay_read_`, `adtool_notify`, `adtool_page_cpc`, `adtool_page_depts`, `adtool_page_overview`, `adtool_page_peak`, `adtool_page_pulse`, `adtool_page_runtoday`, `adtool_page_sales`, `adtool_page_videos`, `adtool_ppc_dest_`, `adtool_ppc_tick_force`, `adtool_ppc_tick_seen`, `adtool_primary_category`, `adtool_profiles_cursor`, `adtool_profiles_day`, `adtool_profit_law`, `adtool_pulse_`, `adtool_pulse_live_`, `adtool_pulse_mode`, `adtool_report`, `adtool_roas_target`, `adtool_roas_target_`, `adtool_rollup_cursor`, `adtool_rollup_hour_cursor`, `adtool_rollup_owed_days`, `adtool_rollup_owed_scan_day`, `adtool_rollup_periods_owed`, `adtool_rollup_rebuild_prep`, `adtool_rollup_step_ms`, `adtool_rollup_step_skips`, `adtool_rollup_tail_day`, `adtool_rollup_yday`, `adtool_rollups`, `adtool_sale_snapshot`, `adtool_sale_tl_cursor`, `adtool_schema_version`, `adtool_tail_reroll_day`, `adtool_today`, `adtool_traffic_backoff_`, `adtool_traffic_backoff_min_`, `adtool_traffic_quota_reserve`, `cs_auto_closer`, `cs_auto_closer_last`, `cs_refund_box_pull`, `cs_refund_recon`, `cs_refund_sheet`, `cs_shadow_key`, `cs_stepin_auto`, `cs_stepin_dispatch`, `cs_stepin_intake`, `cs_stepin_tpl`, `cs_stepin_worker`, `cs_watch_state`, `orders_day`, `supplier_reader_key`, `tracking_fetch_key`, `tracking_trace_rules`, `tt_tz_fixed_at`

## Every constant in the engine
- `PROFIT_ROLES` = `['Management', 'Ops Head']` — collective profit: NOBODY else (A9)
- `ITEM_PROFIT_ROLES` = `['Management', 'Ops Head', 'Advertising Manager', 'CS']` — Review 4 (Hasib): "don't share details of sales analysis to team lead, only loss alerts and nothing else, i don't want to show them the real earnings" — Team Lead is OUT of every profit-bearing read; loss letters still reach them by role.
- `CAMPAIGN_ROLES` = `['Management', 'Ops Head', 'Team Lead', 'Advertising Manager', 'CS']`
- `ADS_CENTRE_FULL_ROLES` = `['Team Lead']` — 21 Nov (owner): "why is the Ads command centre not shown to Husnain as it is to me — fix that, so he sees it as we see it." The command centre's own board (adsBoard) and its WENT NEGATIVE signals go to the Team Lead whole, earnings included, as the one named exception to Review 4. Every other read keeps Review 4 — except the ad tool's own pages (the Product history and the boxes under the rows), opened to the role wi
- `EARNINGS_SEE_ROLES` = `['Management', 'Ops Head', 'Advertising Manager', 'CS', 'Pricing']` — EARNINGS-PURE-BEGIN
- `EARNINGS_KEY_RE` = `/(^|_)(profit|margin|roi|earn|earning|earnings|rev|revenue|roas|actual|net|gross|gap|cpc_max|chain|deduct|fvf|oe)([0-9]*)($|_)/i` — The trailing ([0-9]*) is what catches revenue14 / revenue30 — the windowed names this codebase uses — alongside revenue_14d and the bare rev. 'review'/'revised' do not match: a stem must be followed by digits and then an underscore or the end of the key, never by another letter.
- `EARNINGS_KEYS_EXACT` = `{ target: 1, target_tier: 1, target_pct: 1, tier_targets: 1, promoted_pct: 1, organic_pct: 1, split: 1, split_total: 1, split_incomplete: 1, narrative: 1 }` — `narrative` is here because it is PROSE written from the numbers — "it made £212 last week" is an earning that no key-name strip can see, so the whole block goes rather than its wrapper. The adtoolNarrative route that writes a fresh one stays closed to the role for the same reason.
- `MGMT_ROLES` = `['Management', 'Ops Head']` — EARNINGS-PURE-END
- `TASK_GRACE_MS` = `24 * 3600000` — 18 Nov (owner): THE QUIET DAY. Every task deadline carries a one-day grace the staff are not told about: the deadline SHOWN never moves, but the task only counts as OVERDUE — red marks, overdue tallies, workload "past the deadline" counts — once deadline + 24h has passed. Management's boards may still label the in-between day as grace; staff screens simply do not brand it yet. Implemented by shifting the clock each o
- `REVISION_EXCLUDE_ACCOUNTS` = `['Yaseen Bhai', 'Rabia Masood']`
- `REVISION_BOARD_ROLES` = `['Management', 'Ops Head', 'Advertising Manager', 'Team Lead', 'Listing Manager', 'Item Lister']` — 14 Oct (owner): the 7-day revision board is read by everyone the revision passes through — the Advertising Manager who decides it, the Item Lister who does it, and Management who signs it off. It carries no money, so the lister may read the whole board.
- `LISTING_LOAD_ROLES` = `['Management', 'Ops Head', 'Team Lead', 'Listing Manager', 'Item Lister', 'Product Hunter', 'Sales Operations', 'Advertising Manager', 'Order Processor']` — 18 Oct (owner): the listing workload behind Hunt approvals and Hunt records. Lister emails are staff, not buyers, and no money rides on it, so every role that may read the hunting archive may read this too.
- `REVISION_STATUSES` = `['Started', 'Title & keywords rewritten', 'Photos updated', 'Description & specifics updated', 'Price checked', 'Blocked — need help']` — The words a lister may put on a revision. Short, honest, and the same set everywhere, so a manager reading twenty of these is reading one vocabulary rather than twenty.
- `GOLIVE_PUBLISHERS_DEFAULT` = `['[e-mail]', '[e-mail]', '[e-mail]', '[e-mail]', '[e-mail]', '[e-mail]']` — 4 Oct (owner): the go-live desk is shared between these people (portal_config go_live_publishers overrides; this is the fallback) — each sees every waiting listing draft and may make it live.
- `IP_FREE_EMAILS` = `['[e-mail]', '[e-mail]', '[e-mail]', '[e-mail]', '[e-mail]', '[e-mail]']` — 22 Oct: Sir Hasib's third management email signs in from anywhere too
- `OFFICE_GATE_OFF_UNTIL` = `'2027-01-31T00:00:00Z'` — 25 Nov (owner: "almost every other staff is facing login issues … portal working on one device and not on other"): the pause above ran out on 21 Nov and the gate re-armed against addresses nobody had updated — the exact population it then refused is "everyone who is not management", which is who he names. Stood down again, for long enough that it cannot re-arm behind his back; it re-arms only when the office address 
- `TT_BUILDS` = `{}` — trackingBoard: a build in flight per key, shared by every call that needs it
- `TT_REBUILDING` = `{}` — trackingBoard: the board keys being rebuilt behind an answer (one rebuild per key at a time)
- `HOTMEM` = `new Map()` — §9's 60-second hot cache — in-isolate memory, NOT KV (the free plan's 1k KV writes/day cannot carry a per-minute cache). Best-effort by design: a fresh isolate simply misses. Only used for responses that are identical for every caller who passes the route's gate.
- `THROTTLE` = `new Map()` — per-address failure counters for the throttle — isolate memory on purpose (see throttleNote)
- `ORDER_DAYS_SQL` = `"created_at >= date(?1, '-1 day') AND created_at < date(?2, '+2 day')"` — 24 Dec 2026: a day test written on a FUNCTION of created_at cannot use the index, so each of these counts walked every order ever taken. This leg (a day wider each side, so no time zone can lose an order) goes beside it: ?1 = first day, ?2 = last day.
- `D1_RETRY_READS` = 
```js
new Set(['pageMetrics', 'itemPnl', 'dailyReport', 'mgmtOverview', 'accountHealth', 'bizExtras',
 'truthBoard', 'adsTruth', 'vatBoard', 'profitBoard', 'ordersPulse', 'mgmtPulse', 'csDesk', 'activeListings',
 'ordersBoard', 'adsBoard', 'trafficBoard', 'accountDay', 'itemRisk', 'sheetItems', 'teamPerformanceEngine', 'campaignWatch', 'trackingBoard',
 /* 24 Dec (owner: a screen of Product history boxes read "request failed" in one D1 overload window): the advertising reads a page fires row after row */
 'adtoolListing', 'adtoolCpcListings', 'adtoolLiveSplit', 'adtoolRevisionBoard', 'adtoolItemCampaigns', 'adtoolPeak', 'adtoolProduct', 'adtoolPpcDayReport', 'adtoolListingRevisions'])
```
 — the read-only routes the request handler re-runs once when D1 reports "overloaded" (4 Nov)
- `MEMO_INFLIGHT` = `new Map()` — 21 Dec 2026 (owner: "the whole portal is pathetically slow today"): a page opening fires the same read several times at once (the Dashboard asked pageMetrics five times); each copy ran its own heavy D1 scan and queued the light reads behind it. Identical calls in flight now share ONE computation.
- `PORTAL_KV_ROUTES` = `{ pageMetrics: 1, itemRisk: 1 }` — 21 Dec 2026: the in-isolate memo misses on every fresh isolate, so the heaviest shared reads (4-9 s of D1 each) also keep their answer in KV for the same TTL: whichever isolate answers, a repeat inside the TTL is one KV read. Never older than the TTL — no stale answer is handed out. Keyed by action + role + payload like the memo.
- `WRITE_INTENT_KEYS` = `['op', 'set', 'set_target', 'send', 'apply', 'save', 'refresh', 'reset', 'clear', 'delete', 'decide']` — A payload key that means "do something", not "show me something". Kept deliberately broad: a new write branch on a cached action is then safe by default, and the cost of a false positive is one uncached read.
- `SESSION_CAP_PER_EMAIL` = `25` — Bound the sessions table per person. The token is the tiebreak so the ordering is total (two sign-ins inside the same second must not make the survivor random). 11 Nov (owner: "it logs itself out whenever it likes and all the working refreshes", and a new tab asking for Google again): THIS WAS THE CAUSE, and the ordering was the bug. The cap kept the ten NEWEST-CREATED sessions, so the session a person was working in
- `GOOGLE_AUD` = `'[google id]kr.apps.googleusercontent.com'` — The ONE OAuth client this company has. Google's tokeninfo will happily verify a token minted by ANY app for the same person, so "the signature is good and the email is verified" is not who-asked — it is only who-answered. Until 13 Dec 2026 this engine checked signature, expiry and email_verified but never the AUDIENCE, so a token any other site minted with its own "Sign in with Google" button could be replayed here a
- `THROTTLE_WINDOW_MS` = `600000` — 10 minutes, rolling — never a fixed bucket that resets
- `THROTTLE_MAX` = `20` — failures inside that window
- `THROTTLE_LOCK_MS` = `900000` — 15 minutes of refusal
- `SESSION_TOUCH_MS` = `3600000` — renew at most once an hour
- `ITEM_COST_ROLES` = `['Management', 'Ops Head', 'Team Lead', 'Advertising Manager', 'CS', 'Order Processor']` — Who may see per-item COST/earning and the AliExpress sourcing links (§6 matrix row 4). It is a superset of nobody's business but the order/ads/CS chain: a Lister or Hunter who receives oe AND ali_cost can compute profit = oe − ali_cost (the Main Sheet's own formula) and walk straight through the profit strip. So cost data is stripped for anyone outside this list.
- `ADT_SETTLED_MS` = `60 * 60000` — the longest a finished-days answer is kept, whatever the stamp says
- `EBAY_SCOPES` = 
```js
[
 'https://api.ebay.com/oauth/api_scope',
 'https://api.ebay.com/oauth/api_scope/sell.inventory',
 'https://api.ebay.com/oauth/api_scope/sell.fulfillment',
 'https://api.ebay.com/oauth/api_scope/sell.marketing',
 'https://api.ebay.com/oauth/api_scope/sell.analytics.readonly',
 'https://api.ebay.com/oauth/api_scope/sell.account.readonly',
 'https://api.ebay.com/oauth/api_scope/sell.finances', // probed 403 on existing grants — future consents carry it
].join(' ')
```
 — ---------------- eBay OAuth scaffolding (Phase B2 — waits on the keyset) ---- Per-account user tokens: consent URL → Hasib clicks Allow on each account → the code lands on the redirect (RuName) → exchanged and stored in D1 (refresh token encrypted-at-rest by Cloudflare; access tokens cached in KV).
- `HUNT_SOURCING_BY` = `'hunt@golive'`
- `HUNT_GOLIVE_LINK_SQL` = `"UPDATE golive SET ali_link = ?2 WHERE item_id = ?1 AND COALESCE(ali_link, '') = ''"`
- `HUNT_SOURCING_GAP_SQL` = 
```js

 'FROM provenance pr JOIN hunt_rows h ON h.hunt_id = pr.hunt_id LEFT JOIN sourcing s ON s.item_id = pr.item_id ' +
 "WHERE (COALESCE(s.s1, '') = '' AND json_extract(h.vals, '$.\"Product Link 1 Main supplier\"') LIKE 'http%') " +
 " OR (COALESCE(s.s2, '') = '' AND json_extract(h.vals, '$.\"Product Link 2\"') LIKE 'http%') " +
 " OR (COALESCE(s.s3, '') = '' AND json_extract(h.vals, '$.\"Product Link 3\"') LIKE 'http%') "
```
 — the 15-minute sweep: every provenance-tied item whose sourcing row lacks a slot the hunt can fill
- `PV_SCHEMA` = 
```js
'CREATE TABLE IF NOT EXISTS policy_violations (pv_id TEXT PRIMARY KEY, msg_id TEXT, ' +
 "account TEXT, received_at TEXT, policy TEXT, subject TEXT, item_id TEXT DEFAULT '', title TEXT DEFAULT '', " +
 "keywords TEXT DEFAULT '', hunter TEXT DEFAULT '', body_snippet TEXT DEFAULT '', created_at TEXT)"
```
 — ---------------- Item policy violations — the email archive (owner, 25 Sept) ---------------- "Email Archive of items policy violation … based on all accounts data … take it from messages. Build data from zero, and show all the items there. And if a product hunter is selecting that kind of item with those keywords again then give a warning to the hunter." eBay's own notices ("We hid some of your listings: Counterfeit
- `PV_SUBJECT` = `/(we hid some of your listings|listing.{0,40}(removed|taken down|blocked|hidden)|(removed|blocked).{0,30}listings?\b|didn.{0,2}t follow|wasn.{0,2}t allowed|not allowed on ebay|\bMC0\d\d\b|policy (violation|breach)|intellectual property|\bvero\b|counterfeit|prohibited item|restricted item|product safety)/i`
- `PV_NOT` = `/(feedback removal|feedback remova|late shipment removal|defect removal|update your return policy|policy education|cancellation|second chance|resolved|bid retraction)/i` — NOT violations: seller-tool mail that merely contains "removal"/"policy" — feedback and late- shipment removal requests, the return-policy nag, the education programme call notes.
- `ADTOOL_SCHEMA_VERSION` = `'2026-12-24.4'` — 24 Dec: the Listing revisions page's two tables (adtool_lr_lists, adtool_lr_items) and their two indexes join the DDL fingerprint
- `ADTOOL_SCHEMA_DDL_HASH` = `'394-f4d61a0e'` — 22 Nov: the count moved to 215 on 21 Nov with adtool_neg_ack (Ads command centre), a table created at its own two sites on every use rather than under a guard, so nothing was missing from the database; the marker simply had not been moved with it, and the suite has said so since. Moved here, with no guarded statement added.
- `ADTOOL_SCHEMA_KEY` = `'adtool_schema_version'`
- `ADTOOL_SCHEMA_REFUSED` = `[]` — a statement the database would not accept, and why
- `TT_UA` = `'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/[ip] Safari/537.36'` — ============================ TRACKING TRACE (owner, 2 Dec 2026) ============================ "Build a Tracking page: the day's orders, how many left China, arrived in the UK, are with the national courier, the local courier, out for delivery, delivered, refused — every detail in boxes. Check every tracking three times a day and keep the system updated: where each order is, which is lost, which has an issue, with its 
- `TT_RULES_DEFAULT` = 
```js
{
 no_tracking_days: 3, /* a tracking number should be on the order by day 3 */
 left_china_days: 4, /* the sheet's CHINA check: left China by day 4 */
 uk_days: 7, /* the sheet's UK First / Second check: in the UK by day 7 */
 courier_days: 8, /* with a UK courier by day 8 */
 delivered_days: 10, /* 3 Dec (owner): "our delivery rule is 10 days" — delivered by day 10 (day 9 = one day before) */
 customs_stuck_days: 3, /* import clearance started and not finished for 3 days = custom stuck */
 no_move_days: 5, /* no new scan for 5 days = no movement */
 lost_days: 15, /* no new scan for 15 days and not delivered = possibly lost */
 horizon_days: 45, /* orders older than this are no longer traced */
 recheck_hours: 8, /* kept for old rows; the rounds below are what sets the next read now */
 rounds: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], /* 5 Dec (owner): "the data must update every hour" — a round every hour 07:00-21:00 UK (was 8, 11, 14, 17, 20) */
 final_hour: 20, /* 5 Dec: on the final day a parcel WITH a courier counts as "will miss" only from this UK hour (49 in 50 that are not delivered by 20:00 miss) */
 per_tick: 400, per_call: 40,
}
```

- `TT_STAGES` = `['no_tracking', 'no_scan', 'in_china', 'left_china', 'arrived_uk', 'customs_cleared', 'national', 'local', 'out_for_delivery', 'delivered']`
- `TT_STAGE_LABEL` = `{ no_tracking: 'No tracking yet', no_scan: 'Not scanned yet', in_china: 'In China', left_china: 'Left China', arrived_uk: 'Arrived in UK', customs_cleared: 'Cleared customs', national: 'National courier', local: 'Local courier', out_for_delivery: 'Out for delivery', delivered: 'Delivered' }`
- `TT_FLAG_LABEL` = 
```js
{ refused: 'Refused by the buyer', returned: 'Returned / going back', attempt_failed: 'Delivery attempt failed', address: 'Address problem', awaiting_collection: 'Awaiting collection', delayed: 'Delayed by the courier', customs_hold: 'Held at customs', exception: 'Exception / abnormal',
 customs_stuck: 'Customs stuck', no_move: 'No movement', lost: 'Possibly lost', late: 'Late against the rule' }
```

- `TK_KIND_LABEL` = 
```js
{ no_tracking: 'no tracking number yet', no_scan: 'no scan yet', origin: 'at the sending end', in_flight: 'on its way to the UK',
 arrived_uk: 'arrived in the UK', customs_hold: 'held at UK customs', customs_cleared: 'cleared UK customs', uk_courier: 'with the UK courier',
 ofd: 'out for delivery', attempt: 'delivery attempt failed', address: 'address problem', collect: 'waiting to be collected',
 delayed: 'delayed by the courier', returned: 'going back / refused', delivered: 'delivered', other: 'other scan' }
```

- `TK_TOKENS` = `['timeline', 'quiet', 'item', 'scan', 'when', 'chase', 'day', 'tracking', 'courier', 'name']` — 9 Dec (owner): "an Edit and a Save on every option; once saved, that message is final for parcels of that nature, and every later save replaces it". The edited text is for one buyer; before it is kept, that buyer's own values (name, item, tracking, courier, scan words, dates, scan list) are turned back into {tokens}, so every other parcel of the kind gets its own.
- `TLS_SLOTS` = `[0, 12, 17]` — ---- 17 Dec (owner, fourth word): the standing valuation of every listing's delivery speed ---- Three times a day (00:00, 12:00, 17:00 UK) every listing is re-read over the last 30, 60 and 90 order days, the kept copies are replaced, and a snapshot of the day is written (one row per listing per span), so the page can say what is new, what improved, what worsened and what dropped out since the last valued day.
- `SPL_UA` = `'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/[ip] Safari/537.36'` — ---- 17 Dec (owner, fifth word): SUPPLIER PROBLEMS — listings that sell while their AliExpress supplier is gone ---- "Build the 16 Dec report's Supplier problems table into the tracking portal, with every listing's three supplier links, watch those links constantly, tell us the moment a link is replenished and turn that row green, saying which link (1, 2 or 3) came back and with what quantity." Two pairs of eyes: - t
- `SPL_BLOCK_RE` = `/_____tmd_____|\/punish\?|x5secdata|slidetip|nc_1_n1z|baxia-dialog|captcha-verify|<title>[^<]*(?:verify|verification|captcha|slide)[^<]*<\/title>/i` — the engine's own read of one supplier page. AliExpress rate-limits the datacenter after a burst (its slider page comes back with HTTP 200): such a read is 'blocked', never 'gone', and the watch backs off and waits — the Chrome eyes read those links instead.
- `ADTOOL_ORPHAN_SWEEP_CAP` = `400` — campaigns asked about in one run
- `ADTOOL_ORPHAN_SWEEP_MS` = `60000` — wall clock for one run
- `ADS_ITEM_CAMPAIGNS_PER_TICK` = `14` — The rotation rate (fix 4). Two campaigns a tick meant a RUNNING campaign came round only every 2.6 to 7 hours, so a wrong ad status could stand for most of a day. Fourteen a tick clears the largest account's running campaigns inside the hour at four ticks an hour, and every account's inside the hour with room to spare. The cost is ONE ad-list GET per campaign (the largest campaign on the fleet holds far fewer ads tha
- `ADS_ITEM_MONEY_SLOTS` = `10` — of those 14, how many go to the money order; the remaining 4 are reserved for the campaigns that did NOT spend and were read longest ago, so money first can never starve the quiet ones
- `ADS_ITEM_TICK_MS` = `150000` — 2.5 minutes of wall clock for the whole fleet
- `ADS_ITEM_FETCH_CAP` = `240` — ad-list GETs in one tick, repair re-reads included
- `ADS_REPAIR_CAMPAIGNS_PER_TICK` = `4` — per account, on the tail of the rotation
- `ADS_REPAIR_DAYS` = `2` — the last 2 finished days of money
- `ADS_PROBE_LISTING_CAP` = `300` — the read-only probe’s own bounds, so one campaign can never answer with an unbounded payload
- `ADS_PROBE_RECORD_CAP` = `20`
- `DUP_CONFIRM_MS` = `90 * 60000`
- `ADTOOL_CAMPAIGN_WATCH_MIN` = `10` — a watch outlives the last read by this many minutes
- `ADTOOL_CAMPAIGN_WATCH_EVERY_MIN` = `2` — the cron slot the fast re-read rides
- `ADTOOL_CAMPAIGN_WATCH_CALLS` = `150` — ad-list GETs in one tick, every watched account together
- `ADTOOL_CAMPAIGN_WATCH_DAILY` = `40000` — ad-list GETs a day for the whole watch, fleet-wide
- `ADTOOL_CAMPAIGN_WATCH_ACCOUNTS` = `3` — watched accounts one tick will take on
- `ADTOOL_CAMPAIGN_WATCH_MS` = `90000` — wall clock for one tick, well inside its own two minutes
- `ADTOOL_CAMPAIGN_WATCH_IN_FLIGHT` = `4` — campaigns read at once by the watched re-read; the hourly pass reads one at a time
- `ADTOOL_CAMPAIGN_WATCH_REREAD_S` = `60` — "Re-read now", at most once this often per account
- `ADTOOL_CAMPAIGN_WATCH_ITEM_S` = `30` — one listing on demand, at most once this often
- `ADTOOL_CAMPAIGN_WATCH_ITEM_MS` = `20000` — wall clock for one listing's read: inside the thirty seconds a read handed to waitUntil has
- `ADTOOL_CAMPAIGN_WATCH_KEY` = `'adtool_campaign_watch_'`
- `ADTOOL_CAMPAIGN_WATCH_BY_KEY` = `'adtool_campaign_watch_by_'`
- `ADTOOL_CAMPAIGN_WATCH_CALLS_KEY` = `'adtool_campaign_watch_calls_'`
- `ADTOOL_CAMPAIGN_REREAD_KEY` = `'adtool_campaign_reread_at_'`
- `ADTOOL_CAMPAIGN_REREAD_ITEM_KEY` = `'adtool_campaign_reread_item_'`
- `ADTOOL_CAMPAIGN_WATCH_STATES` = `['watched', 'fleet', 'capped']` — the three things the header can say, and nothing else
- `ADTOOL_CAMPAIGN_WATCH_PAGE_STATES` = `['', 'multi', 'none']` — THE STATES THIS PAGE ACTUALLY ASKS WITH, which is what its memo has to be dropped under: the whole list, the duplicated and the ones in no campaign. Its three sections are three reads of the one action, so there are three and not four: 'in a campaign' is a filter the engine accepts and this page never sends, and naming it here would mean two KV deletes a tick for an answer nobody has ever stored.
- `ADTOOL_LISTING_EBAY_READ_KEY` = `'adtool_listing_ebay_read_'` — ── PRODUCT HISTORY'S OWN EBAY READ, AS A RECORD (22 Nov) ────────────────────────────────────────────── The page is answered first and eBay is asked behind it. This record, one per listing in portal_config, is how the next request (the page's own follow-up a few seconds later) learns whether that read is still running, has landed, or never ran, without the page waiting on eBay even once. `at` is when eBay last ANSWER
- `ADTOOL_LISTING_EBAY_STALL_MS` = `45000` — a read that has not written its finish by then is presumed lost; the next open asks again
- `ADS_ITEM_NET_MINUTES` = `40` — The safety net for the dedicated cron slot below. A new cron string has to be registered on the Cloudflare side as well as listed here, and a slot that was never registered simply never fires: adsItems would then stop dead and nothing would say so. So the 15-minute slot still carries this one line, and it runs the job itself ONLY if no account has had a successful tick for 40 minutes, which can only happen if the ded
- `ADTOOL_CAMPAIGN_WATCH_WARM_MS` = `25000` — the warm after a tick's reads: three lists per account, inside this
- `ADTOOL_CAMPAIGN_WATCH_TICK_MS` = `105000` — and never past this much of the TICK itself. Measured 23 Nov: one account of 60 campaigns took 97 s to read, and the reads are allowed 90 s (ADTOOL_CAMPAIGN_WATCH_MS), so a fixed warm on top could reach 115 s of a two-minute slot and meet the next tick coming the other way. The warm gets whatever is left of this envelope and no more.
- `ADTOOL_CAMPAIGN_WATCH_WARM_UNTIL_MS` = `150000` — good until a little after the next two-minute tick
- `ADTOOL_DUP_SQL` = 
```js

 'SELECT ca.listing_id, COUNT(DISTINCT ca.campaign_id) AS n, GROUP_CONCAT(c.name, \' | \') AS names ' +
 'FROM campaign_ads ca JOIN campaigns c ON c.account = ca.account AND c.campaign_id = ca.campaign_id ' +
 "JOIN items_api ia ON ia.item_id = ca.listing_id AND ia.status = 'ACTIVE' " +
 "WHERE ca.account = ?1 AND (c.status LIKE '%RUNNING%' OR c.status = 'ENDING_SOON') " +
 /* WO-08: a PAUSED cost-per-click ad is not live, and a cost-per-sale ad that has been put away is
 not live either — the second half of that was missing until 16 Nov 2026 */
 "AND (CASE WHEN c.funding_model = 'COST_PER_CLICK' THEN (ca.ad_status = 'ACTIVE' OR ca.ad_status IS NULL OR ca.ad_status = '') ELSE COALESCE(ca.ad_status, '') <> 'ARCHIVED' END) " +
 'GROUP BY ca.listing_id HAVING COUNT(DISTINCT ca.campaign_id) > 1'
```
 — THE DUPLICATION SQL, written once and named, so the feed and the probe cannot ask it two ways. Clause for clause it is adDupVerdict: the INNER JOIN on campaigns is "a campaign no longer on eBay never counts", the items_api join is "the listing itself must be ACTIVE", the status test is RUNNING or ENDING_SOON, the CASE is liveMembershipRow's two branches, and COUNT(DISTINCT ca.campaign_id) is "each campaign counts onc
- `FIN_REFUND_WALK_DAYS` = `120` — 16 Dec 2026 (owner: "fix the books' refund figures"). Two faults, both measured on live orders. 1. A REFUND THAT CAME LATE NEVER REACHED THE BOOKS. financeSync reads 6 days and only an order CREATED in those 6 days was updated: the guard that keeps a partial fee sum off an older order kept its refund off too. A return is refunded 10-30 days after the sale, so nearly every return refund was lost. Amna 16-15480-53132 (
- `RETURNS_TAB_DEFAULT` = `{ 'Saif Bhai': 'SAIF BHAI', 'Azhar Bhai': 'AZHAR BHAI', 'Sir Hasib': 'SIR HASIB', 'Amna Baji': 'AMNA BAJI', 'HAFIZA BHAJI': 'HAFIZA BAJI', 'AZHAR ABRT': 'ABRT', 'Yaseen Bhai': 'YASEEN BHAI', 'Rabia Masood': 'RABIA BAJI' }` — ===== 12 Dec 2026 (owner): RETURNS → the month's "RETURNS & REFUNDS FOR ALL ACCOUNTS" workbook, one tab per account, DATE … QTY filled the hour the Engine first sees the return, never a duplicate (the tab's own CASE ID / order number decide). A return eBay shows DELIVERED BACK to us (state ITEM_DELIVERED) goes the same hour into the "Midnight Return Tasks" workbook, month tab, painted red, so the refund is done that 
- `MIDNIGHT_ACCOUNT_DEFAULT` = `{ 'Saif Bhai': 'Saif Ullah', 'Azhar Bhai': 'Azhar', 'Sir Hasib': 'SIR HASIB', 'Amna Baji': 'Amna Saif', 'HAFIZA BHAJI': 'HAFIZA', 'AZHAR ABRT': 'ABRT', 'Yaseen Bhai': 'YASEEN BHAI', 'Rabia Masood': 'RABIA' }`
- `RETURN_REASON_WORDS` = 
```js
{
 NOT_AS_DESCRIBED: ['not as described', "didn't match", 'didnt match', 'not match'], DEFECTIVE_ITEM: ['defective', 'faulty', 'not working'],
 ARRIVED_DAMAGED: ['item damaged', 'arrived damaged', 'damage', 'broken'], WRONG_ITEM: ['received the wrong', 'wrong item sent', 'wrong item'], ORDERED_WRONG_ITEM: ['ordered the wrong', 'ordered wrong', 'wrong item'],
 ORDERED_DIFFERENT_ITEM: ['ordered the wrong', 'received the wrong', 'wrong item'], MISSING_PARTS: ['missing', 'incomplete'], DOESNT_FIT: ["doesn't fit", 'doesnt fit', 'fit'],
 NO_LONGER_NEED_ITEM: ['no longer', 'not needed', 'changed mind', 'change of mind'], FOUND_BETTER_PRICE: ['better price', 'changed mind', 'no longer'],
 NOT_WORKING: ['not working', 'defective', 'faulty'], ITEM_NOT_RECEIVED: ['not deliver', 'not received'], UNDELIVERED: ['not deliver', 'not received'],
}
```
 — eBay's return reason → the words the team's ISSUE / Reason-for-Refund dropdowns use (first match on the tab's own list wins)
- `CS_REPLACEMENT_PINK` = `'#ff69b4'` — 14 Dec 2026 (owner): a replacement row is PINK on the order sheet — yellow is the team's cancellation mark (since 4 Dec the registry leaves every yellow row out of the counts as a cancelled order), so a yellow replacement read as a cancellation
- `CS_CANCEL_ORANGE` = `'#ff9900'` — 16 Dec 2026 (owner): a cancellation the Engine accepted (nothing ordered on AliExpress yet, no tracking) is ORANGE on the order sheet — Google Sheets' own "orange", well apart from the team's yellow (#ffff00) and peach (#f9cb9c) marks
- `ORDER_BOOK_MONTHS` = `['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']` — ===== 12 Dec 2026 (owner, "a routine protocol from now on"): REPLACEMENT and REFUND from the CS case card ===== Replacement → the order reproduced in full on TODAY's day tab of that account's own order-processing workbook, painted yellow, so the processor buys it like any order. Refund → full or partial (amount, quantity) → a row on the Midnight Return Tasks month tab AND on the account's tab of the month's RETURNS &
- `CS_NAT_SHEET_WORDS` = 
```js
{
 WIMO: { issue: ['not deliver', 'not received', 'not arrived'], reason: ['not delivered'] },
 POD: { issue: ['not deliver', 'not received'], reason: ['not delivered'] },
 FAULT: { issue: ['defective', 'not working', 'faulty'], reason: ['defective'] },
 DAMAGE: { issue: ['damaged', 'damage', 'broken'], reason: ['damaged'] },
 WRONG: { issue: ['wrong item', 'received the wrong'], reason: ['wrong item', 'wrong product'] },
 NAD: { issue: ["didn't match", 'not as described', 'match description'], reason: ['listing issue', 'defective'] },
 RETURN: { issue: ['changed my mind', 'no longer needed'], reason: ['return'] },
 CANCEL: { issue: ['no longer needed', 'changed my mind'], reason: ['cancellation'] },
 FEEDBACK: { issue: ['defective'], reason: ['feedback'] },
}
```
 — how the CS kinds read on the two sheets' dropdowns (first matching word wins; the bridge resolves it)
- `CS_NO_VARIATION` = `'No variation (single listing)'` — what a replacement row's variation cell says when eBay shows the listing has no variations: a blank cell could not tell "the Engine looked, there is nothing to choose" from "the Engine did not put it" (owner, 18 Dec, row 23)
- `CS_MONEY_DONE_RE` = `/^REFUNDED|^ALREADY REFUNDED|^REFUND SENT/i` — 16 Dec 2026 (owner: Midnight rows 190 / 192 / 193 — approved FULL REFUNDs — were never refunded): the Engine had written "CLOSED ON EBAY — no refund sent" on them because an OLD return on each order was closed, and from then on every reader (the hourly watch, the 11:30 PM box, the portal's list) took its own words as "finished" and never looked at them again. A closed return is NOT money back — the buyer kept the ite
- `CS_AUTO_DECLINE_TEXT` = `'Your order has already been dispatched from our end and cannot be cancelled at this stage. Your tracking information will be made available as soon as we receive it from our warehouse.'` — Everything is SHADOW (decided, logged, nothing sent to eBay, the sheets or a buyer) until portal_config cs_auto_live = on — the owner's word flips it. CANCELLATIONS (the owner's rules): a buyer's request → the order's row on its order-processing book (the live sheet, not the mirror): AliExpress order number AND cost both blank = not processed → ACCEPT on eBay (eBay refunds the buyer itself), the row goes CANCELLED + 
- `CS_AUTO_CAP` = `2`
- `CS_AUTO_APPROVAL_COL` = `'APPROVAL', CS_AUTO_RESULT_COL = 'SYSTEM RESULT'`
- `CS_AUTO_APPROVAL_OPTIONS` = `['Approved by M98M', 'Approved by Customer Service', 'Disapproved']`
- `CS_AUTO_DEADLINE_H` = `30` — a deadline closer than this at a non-midnight hour = act now (the next midnight would be too late)
- `CS_AUTO_URGENT_H` = `48`
- `RB_RUN_DEAD_MS` = `40000` — a pass's mark older than this = that pass is over (the platform stops one at 30 s)
- `RB_POST_WAIT_MS` = `180000` — a refund call eBay did not answer: the row says so after 3 minutes
- `RB_WINDOW_MS` = `15 * 60000` — passes keep trying a claimed row this long ...
- `RB_MAX_RUNS` = `4` — ... or this many passes
- `RB_ROW_MIN_MS` = `9000` — a pass starts a row only with this much of its time left
- `RB_POST_MIN_MS` = `10000` — ... and the refund call only with this much left
- `RB_READ_MIN_MS` = `3000` — an eBay read's time limit: at least this ...
- `RB_READ_MAX_MS` = `12000` — ... at most this
- `RB_POST_MAX_MS` = `20000` — the refund call's time limit
- `RB_GATE_MS` = `8000` — the Midnight sheet read's own limit
- `RB_GATE_WAIT_MS` = `10000` — a row waits at most this long after its claim for that read
- `RB_LANES` = `4` — rows a pass works on at once
- `RB_PRESS_BUDGET_MS` = `26000` — the press's own pass (the platform gives work behind an answer 30 s)
- `RB_READ_BUDGET_MS` = `24000` — a pass started by a read of the box
- `RB_TICK_BUDGET_MS` = `20000` — a pass started by the two-minute cron
- `EBAY_ORDER_REFUND_HOST` = `'https://api.ebay.com'` — 15 Dec 2026 (owner pressed Send twice on Yaseen order 21-15527-74471; eBay answered 404 errorId 2002 "Resource not found" both times — nothing was refunded): the order refund was sent to apiz.ebay.com, the host eBay's own page names, but eBay's gateway there does not route the Fulfillment order paths at all. The read-only probe (csRefundProbe) showed it: on apiz the order itself and its refund address both answer 404
- `STEPIN_TPL_DEFAULT` = 
```js
[
 'Hello eBay Support Team,', '', 'Hope you are doing well.', '',
 "We would like to confirm that the item was dispatched on time and has been successfully delivered according to the courier's tracking information.", '',
 'Carrier: {carrier}', 'Tracking Number: {tracking}', 'Dispatch Date: {dispatch_date}', 'Delivery Date: {delivery_date}', 'Delivery Status: {delivery_status}', '',
 "Courier tracking confirms that the parcel was successfully delivered to the buyer's address. Full delivery history confirms that the shipment was completed successfully, and the Proof of Delivery has been provided as evidence.", '',
 'As the tracking confirms successful delivery, we kindly request eBay to close the "Item Not Received" case in our favour and ensure no defect is recorded against our account.', '',
 'Kind regards,', 'Customer Support Team'].join('\n')
```
 — ===== 13 Dec 2026 (owner): ASK EBAY TO STEP IN on item-not-received requests, at 00:01 UK. The owner's SOP text: paragraph 1 and the closing exactly as written; paragraph 2 = THIS parcel's own facts (carrier, tracking, dispatch date, delivery date, delivery status). The owner pastes request / case / order / tracking numbers (one or hundreds, any account — the Engine finds whose each is) or takes every open request; t
- `AUTOMSG_TRIGGERS` = `['ordered', 'shipped', 'arrived', 'return_opened', 'inquiry_opened', 'neg_fb', 'pos_fb', 'buyer_query']` — ---------------- Phase D2: auto-messages (§9-D) — SHADOW until AUTOMSG_LIVE='true' --------- The CS agent's controls are the product: per account, per trigger — on/off, template, delay. Nothing is hardcoded and nothing sends unless that account's row says enabled AND the global gate is armed. Detection reads data the Engine already holds (orders, cases, messages) plus one GetFeedback page per account — and only when 
- `VIOLATION_TYPES` = `['PRODUCT_ADOPTION', 'RETURNS_POLICY', 'HTTPS', 'OUTSIDE_EBAY_BUYING_AND_SELLING', 'ASPECTS_ADOPTION']` — Listing violations (§9-D: instant alert with eBay's exact text) — every 5 minutes, one cheap summary read per account; detail reads happen only when the summary says something exists, which for these accounts is the exception, not the rule.
- `ADS_FAMILIES` = 
```js
{
 std: { model: 'COST_PER_SALE', dims: ['listing_id', 'campaign_id'],
 keys: ['ad_fees', 'clicks', 'impressions', 'sales', 'sale_amount'] },
 cpc: { model: 'COST_PER_CLICK', dims: ['listing_id', 'ad_group_id', 'campaign_id'],
 keys: ['cpc_ad_fees_listingsite_currency', 'cpc_clicks', 'cpc_impressions',
 'cpc_attributed_sales', 'cpc_sale_amount_listingsite_currency'] },
}
```
 — Dimensions differ per funding model, in eBay's own words: "Minimum required dimensionKeys are: listing_id,ad_group_id,campaign_id" for the CPC request. Advanced campaigns are organised into ad groups; Standard ones have none, and asking for that dimension there fails instead.
- `ADTOOL_ROLES` = `['Management', 'Ops Head', 'Advertising Manager']` — ADTOOL-ENGINE-BEGIN ============================================================================ M98M Advertising Tool — engine block. Pure functions first (tested by scripts/adtool-test.js in JavaScriptCore via osascript; nothing here touches D1), then the jobs and the read-only actions. Every table is prefixed adtool_ and additive; every job is gated by a portal_config flag; every page action is gated by role AND i
- `ADTOOL_OPEN_MODULE` = `'module:adtoolProduct'` — 22 Nov (owner): "update product history page in [e-mail] so he can see the ads product history". A Product Hunter is no advertising role, and the owner named ONE person, not the role — so the page opens by the modules grant on his USERS row ('module:adtoolProduct' below), the same grant the sidebar reads, and nobody else of his role moves. He is outside EARNINGS_SEE_ROLES, so the answer leaves with every ea
- `ADTOOL_OPEN_ROLES` = `{ adtoolSearch: ['Team Lead', ADTOOL_OPEN_MODULE], adtoolListing: ['Team Lead', ADTOOL_OPEN_MODULE], adtoolActionLog: ['Team Lead', ADTOOL_OPEN_MODULE], adtoolRegister: ['Team Lead'] }`
- `ADTOOL_TZ` = `'Europe/London'`
- `ADTOOL_DOW` = `['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']`
- `ADTOOL_FEE_RATE` = `0.169` — fleet median eBay fee share of price (Phase 0 finding)
- `ADTOOL_MARGIN_CAP` = `0.8 * (1 - ADTOOL_FEE_RATE)` — 0.665 × price: the formula's ceiling at zero cost
- `ADTOOL_MARGIN_EST` = `0.353` — fleet median margin ÷ price when nothing else is known
- `ADTOOL_PROFIT_LAW` = `'sheet-v1'` — portal_config.adtool_profit_law: any other value makes adtoolRollups rebuild every day under this law
- `ADTOOL_PROFIT_COUNT_KEYS` = `{ profit_view: 1, profitable: 1, profitable_listings: 1 }` — keys that read as "profit" to the regex below but are listing COUNTS or a counts container, not a money figure — the Advertising Overview's profit-as-counts view (Phase 3 of the 27 Sep 2026 big update). Exempt from the collective-profit strip so every advertising role sees the trend; the actual money still travels only on item-keyed rows.
- `ADTOOL_PERIOD_KEYS` = `['today', 'yesterday', 'd7', 'd14', 'd30', 'd90', 'this_week', 'last_week', 'this_month', 'last_month', 'custom']` — ---- pure: the period filter and the today grain (Phase 1B, plan of 27 Sep 2026 §4) ----
- `ADTOOL_CUSTOM_MAX_DAYS` = `120`
- `ADTOOL_TODAY_NUM` = `['spend', 'cpc_spend', 'clicks', 'impressions', 'attr_units', 'attr_revenue', 'orders', 'units', 'revenue', 'raw_priced_sum', 'refunds', 'pending_cost_orders', 'pending_fee_orders', 'unpriced_orders', 'actual_profit']`
- `ADTOOL_CASE_RULES` = 
```js
[
 [/magsafe|magnetic/, 'MagSafe / magnetic'], [/wallet|card holder|card slot|leather|flip/, 'Wallet / leather / card'],
 [/liquid silicone|silicone/, 'Silicone / liquid'], [/\bclear\b|transparent/, 'Clear / transparent'],
 [/armor|armour|rugged|heavy duty|shockproof/, 'Rugged / shockproof'], [/kickstand|\bring\b|\bstand\b/, 'Kickstand / ring / stand'],
 [/matte|glass|frosted|nano/, 'Matte / glass / frosted'],
]
```
 — ---- pure: taxonomy (spec §6.9) ----
- `ADTOOL_CATEGORY_RULES` = 
```js
[
 ['Phone case', /(\bcase\b|\bcover\b).*(iphone|samsung|galaxy|pixel|phone)|(iphone|samsung|galaxy|pixel|phone).*(\bcase\b|\bcover\b)/],
 ['Phone & tablet accessories', /screen protector|lens protector|phone holder|car mount|charger|charging cable|usb[- ]c|lightning|power bank|selfie|tripod|watch strap|watch band|earphone|earbud|airpods|magsafe/],
 ['LED & lighting', /\bled\b|light strip|fairy light|string light|lamp|torch|headlamp|bulb|lantern|night light|solar light/],
 ['Electrical, cables & connectors', /terminal|connector|heat shrink|crimp|wire|fuse|switch|socket|adapter|hdmi|extension lead|multimeter|solder/],
 ['Tools & DIY', /screwdriver|drill|wrench|spanner|plier|tool set|tool kit|sandpaper|sand paper|tape measure|glue|hook|bracket|hinge|blade|saw|clamp|puller|dent/],
 ['Car & motorbike', /\bcar\b|vehicle|windscreen|tyre|tire|motorbike|motorcycle|helmet|goggles|dash cam|seat cover|number plate|van\b/],
 ['Home & kitchen', /kitchen|storage|organiser|organizer|shower|bathroom|towel|curtain|sofa|cushion|pillow|bedding|clothes|laundry|hanger|door|cleaning|scales|thermometer|mop|bin\b/],
 ['Garden & outdoor', /garden|plant|pond|fountain|hose|sprinkler|outdoor|camping|tent|paracord|rope|bbq|patio|solar panel/],
 ['Health, beauty & personal care', /trimmer|shaver|razor|toothbrush|massage|nail|hair|beauty|makeup|skin|bunion|knee|brace|support|insole|posture|medical|pill/],
 ['Pets', /\bpet\b|\bdog\b|\bcat\b|puppy|kitten|aquarium|bird/],
 ['Bags, wallets & fashion', /wallet|purse|bag\b|backpack|belt\b|watch\b|sunglasses|glove|sock|scarf|hat\b|umbrella|jewell/],
 ['Toys, games & hobbies', /\btoy\b|puzzle|game\b|lego|craft|kids|children|party|balloon|fishing|bike\b|bicycle|cycling/],
 ['Office & stationery', /pencil|pen\b|notebook|stationery|office|laptop|mouse\b|keyboard|desk|stand\b|tablet/],
]
```

- `ADTOOL_REGISTER_P1B` = 
```js
[
 ['TODAY_GRAIN', 'Today\'s figures per listing', 'Today\'s spend, clicks, sales from ads and orders for each listing, read again every {sampler_every_min} minutes while a listing on the peak list is inside its own hours and more slowly the rest of the time, at a spacing a manager sets. eBay publishes no ad figures for today until around 08:00 UK, so before then a listing shows its orders only.', 'adtool_intraday_latest, orders → adtool_listing_today', 'With every reading the sampler takes, and skipped when nothing has changed', 'The newest reading is under ten minutes old through the day'],
 ['PERIOD_PARAM', 'The period a page is showing', 'Today, yesterday, the last 7, 14, 30 or 90 days, this or last week, this or last month, or dates you pick. A period that includes today uses today\'s live figures for today and the finished figures for every earlier day.', 'adtool_listing_day, adtool_listing_today, ad_report_tasks', 'Read on every request, and every page says which period it used', 'Tested on all eleven choices and on the week and month edges'],
 ['KV_PAGE_CACHE', 'Page cache', 'A page\'s answer is kept for a short while so opening it again is quick. What a page may show depends on who is asking, so an answer is kept separately for each kind of reader and is never shared across them. Nothing you act on is ever kept.', 'HOT (KV), sync_state', 'On every read, and the busiest pages are prepared in advance with each reading of today\'s figures', 'The first open of a page after a quiet spell comes back from the cache'],
 ['CARRY_HOUR', 'The first ad reading of the day', 'eBay\'s first reading of the day is a running total since midnight, so it is booked against the hour it arrived rather than spread back over the night. Days rolled up before this was fixed still show that first reading sitting inside the 08:00 hour.', 'adtool_ads_intraday → adtool_listing_hour.carry_spend', 'With the hourly roll-up', 'The hours of a day add back up to the day\'s own total'],
]
```
 — the cadence in this text is filled in when the register is seeded (adtRegisterP1BRows), because this array is read at module load and the sampler's constant is declared further down the file: Cloudflare refused a build that read it here directly. The figure still comes from the timer, never typed.
- `ADTOOL_REPORT_LANDING_DAYS` = `8` — HOW FAR BACK A MISSING EBAY REPORT IS STILL ON ITS WAY (11 Nov 2026). ONE number for the two jobs that both have to agree about it: adsReportKick re-files any (day, family) inside this many days that has never been ingested, and the day roll writes a day's ad columns as NULL — not nought — only inside the same window, because that is exactly the window in which "it has not landed yet" is the truth. Older than this an
- `ADTOOL_ROLLUP_BUDGET_MS` = `180000` — ---- THE HOURLY ROLL-UP'S OWN BUDGET (1 Nov) ------------------------------------------------- The roll-up was started every hour at :20 and finished TWICE in thirty hours: Cloudflare ended the invocation with 'exceededResources' and the job row was left reading 'running' for ever, so the hour table, the day rows and every "every hour" stamp on the Peak time page stood still at the last run that happened to finish, w
- `ADTOOL_ROLLUP_RESERVE_MS` = `8000` — held back so the last step's commit, the job row and the trail are always written
- `ADTOOL_ROLLUP_ROWS_PER_S` = `190` — MEASURED, from the only two runs that ever finished: 65,600 rows in 328 s and 53,365 in 350 s, which is 200 and 152 rows a second. Used only where a step's size is known but its time is not.
- `ADTOOL_ROLLUP_COST_MARGIN` = `1.25` — a step is budgeted at a quarter more than it took last time, so a step whose cost is creeping up is never begun on a knife edge
- `ADTOOL_ROLLUP_COST_DECAY` = `0.8` — HOW THE STORED COST FOLLOWS THE MEASUREMENTS: it jumps straight to the worst run and comes down only slowly, this much of it surviving each cheaper run. The asymmetry is the whole point. A step that is sometimes dear and sometimes cheap (yesterday is cheap at the day flip and dear again when eBay's report for it lands and every hour of it is rewritten) must be budgeted at its dear price, or it is begun on its dear da
- `ADTOOL_ROLLUP_FORCE_AFTER` = `2` — A STEP THAT NEVER FITS MUST EVENTUALLY RUN ANYWAY (5 Nov). The gate asks whether a step fits in what is left of the budget, and a step that is estimated dearer than that is left for the next hour. Where the estimate is a GUESS rather than a measurement, that is a trap with no way out: yesterday was budgeted at the cost of rebuilding a whole day from nothing (117 s with the margin) while an ordinary run had about 110 
- `ADTOOL_ROLLUP_DEAD_MIN` = `20` — with no finish written after this long, a run is dead and its row is closed as 'killed'
- `ADTOOL_ROLLUP_DAY_ROWS` = `Math.round(53365 / 3)` — ONE WHOLE DAY, in rows: the 31 Oct 07:20 run wrote 53,365 of them for three days, so this is what rebuilding a day from nothing costs before the hour cursor and the change guard take hold of it.
- `ADTOOL_ROLLUP_WHOLE_DAY_MS` = `adtRollupCostMs(ADTOOL_ROLLUP_DAY_ROWS, ADTOOL_ROLLUP_ROWS_PER_S)` — the first guesses, each replaced by what the step actually takes the first time it runs. The whole days are WORKED OUT from the rows and the measured rate rather than typed, so the figure and the evidence it comes from cannot drift apart; the rest come from the same two runs, which did three full days, the listing facts and a four-day order roll inside 330 to 350 s.
- `ADTOOL_ROLLUP_STEP_MS` = `{ orders: 20000, today: 70000, listings: 20000, yesterday: ADTOOL_ROLLUP_WHOLE_DAY_MS, day2: ADTOOL_ROLLUP_WHOLE_DAY_MS, tail: ADTOOL_ROLLUP_WHOLE_DAY_MS, owed: ADTOOL_ROLLUP_WHOLE_DAY_MS, periods: 12000, catchup: ADTOOL_ROLLUP_WHOLE_DAY_MS, ordersall: 90000, boundary: 15000, report: 20000, roas: 8000, profiles: 30000, forecast: 20000, truth: 20000, warm: 45000 }`
- `ADTOOL_ROLLUP_ORDER` = `['orders', 'today', 'yesterday', 'periods', 'listings', 'owed', 'day2', 'tail', 'boundary', 'report', 'roas', 'profiles', 'forecast', 'truth', 'warm']` — the steps of a steady-state run, in the order the pages need them. Named here so the order is one list a reader can check against the brief rather than a shape to be inferred from the code. `yesterday` sits above `listings` because on the one run a day where eBay's report for yesterday lands it rewrites every hour of it, and that is the step that must have the room. `owed` (5 Nov) is the one addition, and it sits abo
- `ADTOOL_ROLLUP_HOURLY_STEPS` = `['orders', 'today', 'yesterday']` — ---- 5 NOV: THE CATCH-UP GETS AN INVOCATION OF ITS OWN (item 1) ------------------------------- The gate above stopped the roll-up being killed. It did not make the work happen. Over 150 runs `yesterday` ran 6 times and was left 36, and everything behind it in the order was reached only by luck: a step late in the list is asked whether it fits in what is left of a budget that today has already spent, so the answer is
- `ADTOOL_ROLLUP_CATCHUP_STEPS` = `['orders', 'ordersall', 'catchup'].concat(ADTOOL_ROLLUP_ORDER.filter(n => ADTOOL_ROLLUP_HOURLY_STEPS.indexOf(n) < 0))` — the rebuild's two prerequisite steps are named here and not in ADTOOL_ROLLUP_ORDER, which is the order of a STEADY run: a history rebuild is catch-up work by definition.
- `ADTOOL_ROLLUP_CATCHUP_BUDGET_MS` = `420000` — THE CATCH-UP SLOT'S OWN BUDGET, and it is WORKED OUT rather than picked. Dearer than the hourly one because it is not racing today's figures and a whole finished day is the smallest useful piece of its work. THE ARITHMETIC THAT DECIDES IT, on the costs the engine itself had measured at 14:22 on 5 November with the quarter margin on top: the week and month sums 45 s, the listing facts 20 s, a day that is behind 94 s a
- `ADTOOL_ROLLUP_LEASE_MARGIN_MS` = `60000` — how long the family's lease is held past the budget, so a run the platform stopped cannot keep the other slot out for more than its own run plus this
- `ADTOOL_ROLLUP_LOCK_JOB` = `'adtoolRollupFamily'` — the sync_state job the family's one lease lives under. Not either job's own name: runJob already leases per job, and what has to be prevented here is the OTHER job rolling the same day.
- `ADTOOL_ROLLUP_PASS_CALLS` = `4` — HOW MANY CALLS OF A RESUMABLE PER-LISTING PASS ONE RUN MAY MAKE (item 4). The pattern pass does 600 listings a call against a fleet of 1,647 and the forecasts 300 against 1,200, so one call a run could never finish a day: on 4 and 5 November both stopped at their first batch and the pages drew that part-day as the whole fleet. Four calls covers either pass with room for a fleet half again as big, and every call still
- `ADTOOL_OWED_FIELDS` = 
```js
[
 ['spend', 'what eBay billed for the ads', 1],
 ['clicks', 'the clicks', 0],
 ['attr_units', 'the units eBay credits to the ads', 0],
 ['attr_revenue', 'the sales eBay credits to the ads', 1],
 ['orders', 'the orders', 0],
 ['pending_cost_orders', 'the orders still waiting for an Ali cost', 0],
]
```
 — the fields a finished day's stored figures are judged on, with the words a reader needs and whether the figure is money (judged to the penny) or a count (judged exactly)
- `ADTOOL_OWED_CAP` = `90` — the queue holds at most this many days: wider than the comparison's own window, so a window entirely behind its sources can be queued whole and nothing is silently dropped. The cap is here only so a fault somewhere else cannot grow a config row without end.
- `ADTOOL_OWED_SCAN_DAYS` = `60` — HOW FAR BACK THE NIGHTLY COMPARISON LOOKS, and the reason it is this wide. Two months of finished days: the span the month sums are built from, and wide enough that a day cannot rot out of the window before anything notices it. That is not a hypothetical. On 5 November the stale eBay vintage ran over SEVENTEEN days worth £221.90 of spend the portal counted and eBay did not, and two of them were 27 and 28 September, t
- `ADTOOL_PROFILES_DAY_SQL` = `"COALESCE((SELECT value FROM portal_config WHERE key = 'adtool_profiles_day'), '9999-12-31')"` — THE LAST DAY A PER-LISTING PASS ACTUALLY FINISHED, as a scalar a query can cap itself with (item 4). The pages read the newest day their table holds, and these passes write their rows a batch at a time, so from the moment the morning chain starts until the pass finishes the newest day is a PART of the fleet being drawn as the whole of it. On 5 November the owner's ladder read Dead 136 / Declining 16 / Dormant 188 / G
- `ADTOOL_FORECAST_DAY_SQL` = `"COALESCE((SELECT value FROM portal_config WHERE key = 'adtool_forecast_day'), '9999-12-31')"`
- `ADTOOL_HISTORY_START` = `'2026-08-13'` — first day with an eBay ad report in the engine
- `ADTOOL_OWED_SEED_SPANS` = `[['2026-10-12', '2026-10-21'], ['2026-10-29', '2026-11-02']]` — THE DAYS THE 5 NOVEMBER AUDIT FOUND WRONG (item 5), as the two spans it found them in rather than fifteen dates in a row nobody could check: · 12 to 21 October carry an eBay vintage the portal never took: £187 of spend and about a thousand clicks the portal counts and eBay does not. They left the tail window while the roll-up was starved and the old rule would never have reached them again. · 29 October to 2 November
- `ADTOOL_REGISTER` = 
```js
[
 ['AD_SPEND_DAY', 'Ad spend per listing per day', 'What eBay billed for that listing\'s ads that day, both kinds of campaign together, including VAT. It is eBay\'s own figure, not an estimate.', 'ads_daily', 'Once a day, when eBay publishes the previous day', 'The listing figures add up to the account\'s own daily total'],
 ['AD_CLICKS_DAY', 'Ad clicks per listing per day', 'Clicks on that listing\'s ads that day, both kinds of campaign together.', 'ads_daily', 'Once a day, with the spend', 'Added up again from eBay\'s own rows'],
 ['AD_ATTR_UNITS_DAY', 'Units sold through the ad, per listing per day', 'Units eBay credits to that listing\'s ads that day. eBay decides what counts, not us.', 'ads_daily', 'Once a day, with the spend', 'Added up again from eBay\'s own rows'],
 ['AD_ATTR_REVENUE_DAY', 'Sales through the ad, per listing per day', 'The money eBay credits to that listing\'s ads that day.', 'ads_daily', 'Once a day, with the spend', 'Added up again from eBay\'s own rows'],
 ['ROAS', 'Return on ad spend', 'Sales that came through the ad divided by what the ad cost. A ROAS of 4 means four pounds of sales for every pound spent.', 'adtool_listing_day, adtool_scope_day', 'With the hourly roll-up', 'Worked out again from the raw totals'],
 ['MARGIN_BEFORE_ADS', 'Profit per unit before ads', 'What one unit earns before any ad cost. We use the cost on the Main Sheet where there is one, otherwise what this listing\'s own orders over the last 90 days actually earned, otherwise an estimate from the price. Every listing says which of those it used.', 'items_facts, orders, items_api', 'With every roll-up', 'The source is printed on every listing'],
 ['BREAKEVEN_ROAS', 'The ROAS a listing needs to break even', 'The price divided by the profit per unit before ads. Below this the ad costs more than the sale earns.', 'adtool_listings', 'With the profit per unit', 'Worked out again from the price and the margin'],
 ['EST_AD_PROFIT', 'Old estimated ad profit, no longer shown', 'An older estimate of ad profit, replaced by real profit on every screen in September 2026. It is kept only so the old and new figures can be compared, and is never sent to a page.', 'adtool_listing_day.ad_profit', 'With the roll-up', 'Compared against the frozen test set'],
 ['PROFIT_SHEET_LAW', 'Profit per listing per day', 'Profit after eBay fees, product cost, ad spend and returns, the same way the Sales Analysis sheet works it out. Orders we cannot cost yet are left out and counted separately.', 'adtool_orders (sale_price, ebay_fees, ali_cost, refunded), ads_daily.cpc_spend → adtool_listing_day.actual_profit; week / month / scope grains re-summed from it', 'Every hour for the last few days, and again overnight once eBay\'s fees have settled', 'Checked against the Sales Analysis sheet for every account each morning, over the last seven days'],
 ['PENDING_FEE_ORDERS', 'Orders whose eBay fees have not arrived yet', 'Orders on that day that eBay has not charged fees for yet. They are left out of the profit figure and counted beside it as orders not costed yet, so a profit figure is never quietly wrong.', 'adtool_orders → adtool_listing_day.pending_fee_orders', 'With the roll-up. Fees arrive through the day', 'Falls to nothing for a day once all its fees have arrived'],
 ['PROFIT_ITEM_ONLY', 'Profit only ever leaves per item', 'The owner\'s rule for the advertising portal: a profit figure may travel with a single item, never as an account or company total. Every answer these pages give is stripped of collective profit on the way out.', 'ADTOOL_ACTIONS (every phase)', 'On every answer', 'A test proves the strip takes profit off account rows and leaves it on item rows'],
 ['ORDERS_UK_DAY', 'Orders a day, all channels', 'Orders placed that day by UK date, counting cancelled ones out.', 'adtool_orders', 'Every hour', 'The UK date is worked out two different ways and the two are compared'],
 ['UNITS_UK_DAY', 'Units a day, all channels', 'Units on those orders, by UK date.', 'adtool_orders', 'Every hour', 'The same check as the order count'],
 ['ORDERS_UK_HOUR', 'Orders by UK date and hour', 'The same orders, counted into the UK hour they were placed in.', 'adtool_listing_hour', 'Every hour: today\'s hours as they finish, and a finished day only where a figure has moved', 'The same check as the order count'],
 ['SLOT_SHARE', 'Share of orders by time of day', 'Orders split into night, morning, afternoon and evening in UK time, each as a share of the day.', 'adtool_listing_slot', 'Every hour', 'The four shares add up to the whole'],
 ['ORGANIC_UNITS', 'Units not credited to ads', 'All units for the day less the units eBay credits to ads, never below zero. It is close rather than exact, because eBay dates ads and orders on different clocks.', 'adtool_listing_day', 'With the roll-up', 'Never negative'],
 ['TOE_ORDER', 'What an order earns before costs', 'The sale price less eBay\'s fees.', 'adtool_orders', 'Every hour', 'Follows the same chain as the Sales Analysis sheet'],
 ['VAT_EX_ADS_ORDER', 'VAT on an order, before the ad cost', 'A sixth of the sale, less a sixth of the fees and a sixth of the product cost.', 'adtool_orders', 'Every hour', 'Follows the same chain as the Sales Analysis sheet'],
 ['ACTUAL_PROFIT_LISTING_DAY', 'Profit per listing per day, as stored', 'The same figure described under profit per listing per day. An older way of working it out was dropped in September 2026.', 'adtool_listing_day.actual_profit', 'With the roll-up', 'Checked against the Sales Analysis sheet'],
 ['AD_SPEND_UK_HOUR_SAMPLED', 'Ad spend by UK hour, from readings', 'eBay gives no hourly ad figures, so its running total is read every few minutes and the difference booked to the hour it arrived in.', 'adtool_ads_intraday → adtool_listing_hour.spend_s', 'Every hour for today, once more when the day closes and again when eBay publishes it, and a day older than that only where a figure has moved', 'The hours add up close to the day eBay finally publishes'],
 ['AD_SPEND_UK_HOUR_RECONCILED', 'Ad spend by UK hour, corrected', 'The hourly readings scaled so they add up to exactly the day eBay published.', 'adtool_listing_hour.spend_r', 'Once eBay\'s figure for the day arrives', 'The hours add up to the day exactly'],
 ['HOURLY_STATUS', 'How good an hourly ad figure is', 'One of four states: nothing read yet, too few readings to trust, read but not yet corrected, or corrected against the day eBay published.', 'adtool_listing_hour', 'With the roll-up', 'The state is shown on every hourly panel'],
 ['AD_LIVE_MEMBERSHIPS', 'Ads live on a listing', 'A listing counts as advertised when its campaign is running and its ad is active, or, for pay-on-sale campaigns, simply exists and is not archived. The whole tool uses this one rule and never a second one.', 'campaigns, campaign_ads', 'Every fifteen minutes', 'The account totals only ever cover live ads'],
 ['AD_PAUSED_IN_CAMPAIGN', 'Ads paused inside a campaign', 'Ads paused rather than removed. Only pay-per-click campaigns have this, as pay-on-sale ads carry no state of their own on eBay.', 'campaign_ads', 'Every fifteen minutes', 'Checked against eBay\'s own campaign screen on a few listings'],
 ['UNRESOLVED_CAMPAIGN_IDS', 'Campaigns we have ads for but cannot name', 'Ads pointing at a campaign eBay no longer lists, so we have the spend but not the name it belongs to.', 'campaign_ads, campaigns', 'Every hour', 'Counted against a frozen baseline'],
 ['ZERO_SALE_SPEND', 'Ad spend on days with no sale from the ad', 'Spend on days where the ad brought in nothing at all.', 'adtool_scope_day.zero_sale_spend', 'With the roll-up', 'Added up again'],
 ['WEEKDAY_OF_REPORT_DAY', 'Which weekday an ad figure belongs to', 'The weekday of the day eBay dates its ad report to. eBay dates ads by its own clock while orders arrive on UK time, so the two are lined up here once rather than page by page.', 'adtool_listing_day.weekday', 'With the roll-up', 'Tested on a known Monday'],
 ['SHIFTED_HOUR_SHARE', 'Orders in the hour the two clocks disagree about', 'Through British Summer Time, orders in the first UK hour of the day fall on eBay\'s previous ad day. This is how big that sliver is, so nobody mistakes it for a real pattern.', 'adtool_orders', 'Daily', 'Measured at under two per cent of orders'],
 ['PARITY_FLEET', 'Checked against the frozen test set, company totals', 'Our totals over a fixed past period against figures checked by hand at the time. Spend, clicks, units and sales have to match exactly.', 'ads_daily, adtool_listings, adtool_fixture', 'Every morning', 'Recorded as a pass or a failure every morning'],
 ['PARITY_WEEKDAY', 'Checked against the frozen test set, by weekday', 'The same comparison, split by weekday.', 'same', 'Every morning', 'Recorded as a pass or a failure every morning'],
 ['PARITY_ACCOUNT_WEEKDAY', 'Checked against the frozen test set, by account and weekday', 'The same comparison, split by account and weekday.', 'same', 'Every morning', 'Recorded as a pass or a failure every morning'],
 ['PARITY_DATE', 'Checked against the frozen test set, by date', 'The same comparison, split by date.', 'same', 'Every morning', 'Recorded as a pass or a failure every morning'],
 ['PARITY_LISTING', 'Checked against the frozen test set, by listing', 'The same comparison for every listing in the set. Spend, clicks, units and sales have to match exactly.', 'same', 'Every morning', 'Recorded as a pass or a failure every morning'],
]
```
 — ---- job: register seed (spec §11.3) ----
- `ADTOOL_MIN_SP` = `1.5` — ---- review verdict rules (spec §11.1): the 30-day review's Tue/Thu and Sunday verdicts and confidence tiers, re-implemented as one pure function so the truth check can reproduce them from the raw report rows ----
- `ADTOOL_LANDING_DAYS_SHOWN` = `3` — ══ A DAY WHOSE EBAY ADVERTISING REPORT HAS NOT LANDED ═══════════════════════════════════════════ The owner, 11 Nov 2026: "why advertising portal is showing - and not available and 0.00 in yesterday's data of whole portal? fix it please." What had happened: eBay refused the once-a-day report request for 10 November with a 429, nothing re-asked it inside that day, and the day table held the order side alone with its a
- `ADTOOL_PATTERN_KINDS` = `['all', 'd28', 'this_month', 'last_month', 'this_week', 'last_week', 'month', 'week']` — THE FOUR PATTERN BLOCKS OVER A WINDOW THE READER CHOOSES (owner, 9 Nov 2026: "I need time slots of all time; weekly profile of all time; hour x weekday of all time; need best dates of the month with proper dates, and date selection option of month and week"). Until today those four blocks on Product history were FIXED and their headings said so in typed words: the time slots and the hour grid over the last 28 days, t
- `ADTOOL_PATTERN_MONTHS` = `['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']`
- `ADTOOL_PATTERN_DATES_CAP` = `40` — a calendar span is a month or a week, never more
- `ADTOOL_KV_DEFAULT_PERIOD` = `{ adtoolAccounts: 'd30', adtoolCategories: 'd30', adtoolCases: 'd30', adtoolSlots: 'd28', adtoolPlan: 'd30', adtoolCpcListings: 'd30', adtoolOverview: 'd30', adtoolCampaignBoard: 'd7', adtoolCampaignListings: 'd7' }` — The window an action falls back to when the page sends none (adtPeriodOr's defaultKey per action). A payload that names exactly this window means the same request as an empty payload, so the two must hash alike — the hourly warm writes {} and the period bar always sends {period:'d30'}. Only actions listed here drop their default; an action absent from the list keeps `period` in the key (adtoolListing answers a period
- `ADTOOL_KV_STALE_MAX_MS` = `20 * 60000` — the oldest stored answer a reader is shown while a fresh one is made behind it
- `ADTOOL_KV_REFRESH_LOCK_S` = `120` — one rebuild at a time per key; a rebuild that died frees itself by then
- `ADTOOL_KV_TTL_MS` = 
```js
{ adtoolToday: 60000, adtoolCommand: 60000, adtoolRunToday: 60000, adtoolCpcListings: 120000, adtoolOverview: 120000, adtoolDepts: 300000, /* 10 Nov: every advertising figure moves within five minutes */
 /* the campaign pages read the campaign map, which the sync refreshes every few minutes, and the finished
 day figures behind it, which move once an hour. Two minutes keeps a page flag switched off honoured
 inside the ceiling the gate above states, and still spares the owner the whole compute on every click. */
 adtoolCampaignBoard: 120000, adtoolCampaignListings: 120000,
 /* 14 Nov: THIRTY SECONDS for Where each listing advertises, because the account on it is now
 re-read from eBay every two minutes and the page polls inside the minute. Two minutes of memo
 would have thrown that away: a change made on eBay would have shown up to two minutes after the
 reading that found it. The watch job drops this page's entries by name the moment it has read an
 account, so the figure is the ceiling for a reader who is NOT watching an account. */
 adtoolItemCampaigns: 30000,
 /* Stopped yesterday / Activated today: ONE MINUTE. Activated today is a page about today, and the
 sync writes into it every few minutes, so it has to move. Peak times only reads finished days
 and a list people keep by hand, and the two writes behind that list drop this entry themselves
 rather than leaving the page two minutes stale. */
 adtoolChangeDay: 60000, adtoolPeak: 120000,
 /* Price automation reads a plan its own job stamps every five minutes; two minutes keeps the
 page inside the five-minute law with the same headroom every other advertising page gets */
 adtoolPulse: 120000,
 /* 28 Oct: Entire Live Listings reads the campaign map, which the sync refreshes every few minutes,
 and the finished day figures behind it, which move once an hour. Potential CPC reads orders and
 finished days. Two minutes keeps a page flag switched off honoured inside the ceiling the gate
 states, and still spares the owner the whole compute on every click between tabs. */
 adtoolLiveSplit: 120000, adtoolPotentialCpc: 120000,
 /* 31 Oct, §4: Videos reads the video table the hourly sweep writes, the finished days behind the
 cohort and eBay's traffic windows, and it runs the Overview's own two actions for the cohort on
 top of that. None of those move inside two minutes, and the ceiling is what keeps a page flag
 switched off honoured inside the time the gate states. */
 adtoolVideoBoard: 120000,
 /* 2 Nov: Product history. The same two minutes the other listing-level pages take, and for the
 same reason: it reads the finished day figures, which move once an hour, and the today grain,
 which moves every few minutes, and it is a page a person reads rather than acts on. The two
 writes that page DOES make, a note and a written narrative, drop this entry themselves rather
 than leaving a reader looking at their own note missing for two minutes. */
 adtoolListing: 120000 }
```
 — adtoolDepts is a once-a-day classification: a listing's age turns over at midnight and the sales windows behind it end yesterday, so nothing in its answer can move between two rollups. Half an hour is therefore generous without ever being a day stale, and it is short enough that an owner who edits one of the eight numbers sees the page follow within the half hour.
- `ADTOOL_DUP_RULE` = `'Being live in a campaign means the campaign is running, the listing is active, and its own ad is neither stopped nor put away. A campaign that is no longer on eBay never counts, and each campaign counts once however many ad records eBay returns for it. It is the same test every advertising page uses.'` — the rule in words, for the page to print instead of a sentence typed into a view file
- `ADTOOL_REGISTER_P2` = 
```js
[
 ['CAMPAIGN_BID_BUDGET_DATES', 'A campaign\'s bid, daily budget and dates', 'The bid percentage, daily budget, start date and end date exactly as eBay returns them. The budget arrives as text and is read as a number wherever it is compared with anything.', 'campaigns', 'Every few minutes', 'Compared with eBay\'s own campaign settings on a few campaigns'],
 ['AD_STATE_LABEL', 'An ad\'s state inside its campaign', 'For pay-per-click ads: active, paused or archived, with a blank state read as active because eBay has not stamped it yet. A pay-on-sale ad simply exists and is live unless it has been archived.', 'campaign_ads, campaigns', 'Every fifteen minutes', 'Compared with eBay\'s own campaign screen on a few listings'],
 ['AD_STATUS_EVENTS', 'Every time an ad changes state', 'Each time eBay\'s answer differs from the state we last saw, the change is written down with the time we saw it. An ad appearing for the first time starts from blank, and one that disappears is recorded as removed.', 'adtool_campaign_ad_events', 'Every fifteen minutes', 'Pause history compared with eBay\'s own on one listing'],
 ['CAMPAIGN_ARCHIVE', 'Campaigns that have left eBay\'s list', 'When a campaign stops appearing in eBay\'s list, its last known name, state and budget are kept, so old spend still has a campaign name against it.', 'adtool_campaign_archive', 'Every few minutes', 'Campaigns we could not name before and now can, counted on the Campaigns page'],
 ['CAMPAIGN_SPEND_DAY', 'Ad spend per listing per campaign per day', 'The same daily report from eBay, read per campaign instead of added up per listing, so a listing in two campaigns can be told apart.', 'adtool_ads_daily', 'Once a day, when eBay publishes the previous day', 'The campaigns add back up to the listing\'s own day'],
 ['AD_REPORT_VINTAGE', 'Every version of a day\'s ad report, kept', 'eBay keeps crediting late sales to a day for a while afterwards, so each pull of a day is kept rather than written over the last one. The newest is what the pages show.', 'adtool_ads_daily_vintage', 'Daily, with a re-pull of the previous week', 'Two pulls of the same day differ only by eBay\'s late credits'],
 ['ISSUE_UNRESOLVED_IDS', 'Ads pointing at a campaign we cannot name', 'How many campaigns we hold ads for but cannot name, how many listings they touch, and what they spent over the last 30 days.', 'campaign_ads, campaigns, adtool_campaign_archive, ads_daily', 'Worked out when you open the Campaigns page', 'Compared with the baseline taken at review'],
 ['ISSUE_DUAL_FUNDING', 'Listings advertised two ways at once', 'Listings live in a pay-per-click campaign and a pay-on-sale campaign at the same time, so the same sale is charged for twice.', 'campaign_ads, campaigns, items_api', 'Worked out when you open the Campaigns page', 'Compared with the baseline taken at review'],
 ['ISSUE_ZERO_SALE_SPEND', 'Listings spending with nothing to show', 'Listings that have spent over the last 30 days and brought in no sale through the ad at all, counting both kinds of campaign.', 'ads_daily', 'Worked out when you open the Campaigns page', 'Compared with the baseline taken at review'],
 ['ISSUE_ENDED_STILL_SPENDING', 'Ended or sold-out listings that still spent', 'Listings that are no longer active, or have nothing left to sell, yet still spent in the last week.', 'ads_daily, items_api', 'Worked out when you open the Campaigns page', 'Compared with the baseline taken at review'],
 ['ISSUE_CAMPAIGN_OFF_STILL_SPENDING', 'Stopped campaigns that still spent', 'Campaigns paused or ended on eBay that still carry spend on the last couple of days eBay published.', 'campaigns, adtool_ads_daily', 'Worked out when you open the Campaigns page', 'Needs the per-campaign daily spend to be in first'],
 ['ISSUE_PAUSED_LONG', 'Ads left paused for over a week', 'Pay-per-click ads paused inside a running campaign for more than seven days. Either they should be running or they should be out.', 'campaign_ads, adtool_campaign_ad_events', 'Worked out when you open the Campaigns page', 'Counted on the Campaigns page'],
]
```

- `CAMPAIGN_STAMP_MS` = `60 * 60000` — an unchanged campaign still has its synced_at moved this often
- `ADTOOL_REGIME_JSD` = `0.05` — how far two hour shapes may diverge before it is a drift
- `ADTOOL_REGIME_CONSEC` = `3` — how many days running it has to diverge
- `ADTOOL_REGIME_MIN_ORDERS` = `20` — below this on either side, the rule declines to call it
- `ADTOOL_WEEK_DESCRIPTORS` = 
```js
{
 weekday_ratio: { label: 'weekday spread', up: ['the gap between its best and worst weekday widened', 'demand is concentrating on particular days', 'pause the weak weekdays and keep the budget for the strong ones'], down: ['the weekday gap narrowed', 'demand levelled out across the week', 'a flat all-week schedule now fits — no need to pause days'] },
 slot_hhi: { label: 'hour concentration', up: ['sales concentrated into fewer hours', 'buyers are clustering into a narrower window', 'focus bids and the daily review on the peak slot'], down: ['sales spread across more hours of the day', 'demand broadened through the day', 'an all-day schedule now fits better than a peak-hour one'] },
 cv28: { label: 'volatility', up: ['day-to-day sales grew more erratic', 'the listing is running hot and cold', 'judge it on weekly totals, not single days, before acting'], down: ['day-to-day sales steadied', 'demand became more predictable', 'you can trust shorter windows for decisions now'] },
 ad_dependence28: { label: 'ad dependence', up: ['the ad is carrying more of the sales', 'organic demand is thinning', 'confirm it still sells without the ad before raising spend'], down: ['more of the sales are coming organically', 'the listing is standing on its own more', 'you can lean off the ad without losing the sales'] },
 spend_elasticity: { label: 'spend elasticity', up: ['extra spend is buying more units than before', 'the audience has room to grow', 'there is headroom to scale spend on it'], down: ['extra spend is buying fewer units than before', 'the audience is saturating', 'hold or trim spend — more is not returning more'] },
}
```

- `ADTOOL_REGISTER_P3` = 
```js
[
 ['PROFILE_WEEKDAY', 'How a listing sells on each weekday', 'Units a day for each weekday, with recent weeks counted more heavily. A listing with little history is pulled toward the average for its account and product type, so one thin week cannot swing it.', 'adtool_listing_day', 'Every morning, and caught up through the day if it falls behind', 'The raw count and rate are stored beside the smoothed one'],
 ['PROFILE_WEEKDAY_P', 'Whether a weekday pattern is real', 'The weekday labels are shuffled a thousand times to see how often chance alone spreads the days this far apart. A pattern is only called real when chance rarely does.', 'adtool_listing_day', 'Every morning', 'Across the company Saturday comes out genuinely better, while Tuesday and Thursday do not'],
 ['PROFILE_SLOT', 'How a listing sells by time of day', 'The share of a listing\'s orders falling in each quarter of the day, pulled toward the account\'s own shape where the listing has few orders.', 'adtool_orders', 'Every morning', 'The shares add up to the whole, and the order count is stored beside them'],
 ['PROFILE_HOUR_WEEKDAY', 'How a listing sells by hour and weekday', 'The same idea an hour at a time, pulled toward the account\'s own shape where the listing has few orders.', 'adtool_orders', 'Every morning', 'The order count is stored beside it'],
 ['PROFILE_DOM', 'How sales move through the month', 'Each date of the month, and the month split into five stretches, shown only once a listing has about three months of history behind it.', 'adtool_listing_day', 'Every morning', 'Across the company the last week of the month sells best and the first week spends most'],
 ['REGIME_CHANGE', 'A listing\'s pattern has changed', 'The shape of the last week\'s selling hours against the four weeks before it. A real change has to hold for three days running and have enough orders behind it to mean anything.', 'adtool_orders', 'Every morning', 'Tested on made-up data where the shift is known in advance'],
 ['STAGE', 'Where a listing is in its life', 'Dead, dormant, launching, growing, declining or settled, decided in that order from the trend of the last four weeks, how its level compares with its own past and its best, and the points where the trend visibly broke. Each comes with how sure we are.', 'adtool_listing_day, adtool_listings, campaign_ads', 'Every morning', 'Every change of stage is written down with its date'],
 ['DESCRIPTORS', 'What a listing\'s selling looks like', 'Its best and worst weekday and whether that gap is real, its busiest quarter of the day and how concentrated it is, how steady its daily units are, how often it sells nothing, how much of it comes through ads, and how far extra spend has actually moved units.', 'adtool_listing_day, adtool_listing_week, profiles', 'Every morning', 'Stored for each day'],
]
```

- `ADTOOL_PROFILE_BATCH` = `600` — ---- the profiles job: fleet / account / category priors first, then listings in batches with a cursor ----
- `ADTOOL_STAGE_EXPLAIN` = 
```js
[
 { stage: 'Launch', meaning: 'A new listing still finding its footing.', how_calculated: 'listed under 28 days ago, or first order under 21 days ago.', action: 'give it time and a modest ad budget; do not judge or stop it yet.' },
 { stage: 'Growth', meaning: 'Sales are climbing.', how_calculated: '28-day unit trend rising over 1 % per day AND the last 28 days at least 1.2× the previous 28.', action: 'feed the winner — raise budget while it stays profitable; this is where to scale.' },
 { stage: 'Plateau', meaning: 'Steady, established sales with no strong trend.', how_calculated: 'none of the other stages fire — the trend is flat and level is holding.', action: 'hold spend at its efficient level; look for a slot or weekday edge rather than more budget.' },
 { stage: 'Decline', meaning: 'Sales are fading.', how_calculated: '28-day trend falling over 1 % per day, persistent for 14 days, and the level below 0.8× its own peak.', action: 'reduce spend; do not scale into a falling listing; consider a refresh or replacement.' },
 { stage: 'Dormant', meaning: 'Almost no recent sales, but it has sold before.', how_calculated: 'under 1 unit in the last 14 days while lifetime units are above zero.', action: 'pause the ad; spend here is chasing demand that is not there now.' },
 { stage: 'Dead', meaning: 'No sales at all and no active ad.', how_calculated: 'zero units in the last 42 days and no active ad.', action: 'end or relist; there is nothing for the ad to work with.' },
]
```

- `ADTOOL_REGISTER_P4` = 
```js
[
 ['FORECAST_UNITS', 'Expected units per listing, 30 days ahead', 'A few ways of projecting are tried, from a simple one for listings that sell rarely to one that follows a weekly rhythm for listings that sell every day. Whichever did best on the listing\'s own past is the one shown, and if none of them beats simply repeating last week, last week is what you get.', 'adtool_listing_day, adtool_profiles', 'Every morning, and caught up through the day if it falls behind', 'Scored against simply repeating last week: a score under 1.0 beats it, and most listings with real sales do'],
 ['FORECAST_BAND', 'The likely range around a forecast', 'The forecast is run again two hundred times with the size of its own past misses thrown back in, and the range covers the middle eight runs in ten. Never below zero.', 'adtool_forecast', 'Every morning', 'About eight in ten of the real days land inside the range'],
 ['FORECAST_MONEY', 'Expected sales, spend and gain from a forecast', 'Expected units times the price for sales, expected units times what a unit has recently cost in ads for spend, and the expected gain from the ads, being the share that comes through ads times the margin, less that spend.', 'adtool_forecast, adtool_listings', 'Every morning', 'What actually happened is shown next to what was forecast, for the last fortnight'],
 ['MODEL_SCORE', 'How well each way of forecasting did', 'Each way is tested on the listing\'s own last eight weeks, forecasting a fortnight ahead from a fresh start each week. It is scored against simply repeating last week, and on how often the real day landed inside its range.', 'adtool_model_scores', 'Every morning', 'Each listing keeps the score of every way tried beside the one chosen, so the choice can be read back afterwards'],
]
```

- `ADTOOL_FORECAST_BATCH` = `300`
- `ADTOOL_ALERT_RULES` = 
```js
{
 A01: { sev: 'high', cool: 3, text: 'ROAS below break-even on 5 consecutive days with spend ≥ £2/day', action: 'stop', why_matters: 'Five straight days paying more for clicks than the sales are worth — every extra day burns cash with no path to profit.' },
 A02: { sev: 'high', cool: 3, text: 'real profit (Sales Analysis law) below −£10 over 7 days and below 0 over 30 days, every order priced (Ali cost typed and eBay fees landed)', action: 'stop', why_matters: 'The listing is losing real money after fees, cost and returns — not an estimate — so the ad spend is coming straight out of profit.' },
 A03: { sev: 'high', cool: 5, text: 'zero-sale spend ≥ £10 in 14 days', action: 'stop', why_matters: '£10 or more of clicks bought nothing — the ad is paying for traffic that never converts.' },
 A04: { sev: 'high', cool: 1, text: 'listing ended or sold out while an ad is active', action: 'check', why_matters: 'Money is being spent advertising a listing buyers cannot actually purchase.' },
 A05: { sev: 'medium', cool: 7, text: 'charged by both a CPC and a cost-per-sale campaign — live in both now, or billed for both on the same day', action: 'check', why_matters: 'The same sale is being paid for twice — two ad fees on one listing quietly double its ad cost.' },
 A06: { sev: 'high', cool: 2, text: 'campaign paused/ended but spend accrued in the last 2 days', action: 'check', why_matters: 'eBay is still billing a campaign that should have stopped — spend with no one watching it.' },
 A07: { sev: 'high', cool: 3, text: 'daily spend under 50 % of the 7-day average for 2 days (went dark)', action: 'check', why_matters: 'A listing that normally sells has almost stopped spending — a winner may have been paused or capped by mistake.' },
 A08: { sev: 'medium', cool: 2, text: 'daily spend over 200 % of the 7-day average', action: 'check', why_matters: 'Spend has doubled overnight — a budget or bid change may be running away before anyone has seen the return.' },
 A09: { sev: 'medium', cool: 14, text: 'margin before ads under 40 % of the fleet median for its price band, ads running', action: 'reduce', why_matters: 'The product barely earns before ad cost, so any spend on it turns thin margin into a loss faster than a healthy listing.' },
 A10: { sev: 'medium', cool: 3, text: 'attributed units down over 50 % week on week with spend flat or up', action: 'reduce', why_matters: 'Paying the same or more for half the sales — the ad has lost its efficiency and profit is leaking.' },
 A11: { sev: 'medium', cool: 21, text: 'stage flipped to Decline or Dormant', action: 'check', why_matters: 'Demand is fading; ad spend set for its better days is now chasing a shrinking market.' },
 A12: { sev: 'low', cool: 7, text: 'campaign id referenced by ads but missing from the campaigns table', action: 'check', why_matters: 'An ad is billing against a campaign the tool cannot see — its spend cannot be attributed or controlled until it is resolved.' },
 A13: { sev: 'low', cool: 14, text: 'ad still attached to a paused campaign for over 7 days', action: 'check', why_matters: 'An ad has sat on a paused campaign for over a week — it should be moved to a live campaign or removed.' },
 A14: { sev: 'high', cool: 1, text: 'ads report for yesterday not received by 07:30', action: 'check', why_matters: "Yesterday's numbers have not arrived, so today's stop and push decisions would be made blind." },
 A15: { sev: 'low', cool: 7, text: 'budget-capped on ≥ 3 of the last 7 days with 7-day ROAS ≥ 1.5× break-even (under-funded winner)', action: 'push', why_matters: 'A profitable winner keeps hitting its budget ceiling — it is leaving sales on the table every capped day.' },
 A16: { sev: 'high', cool: 1, text: 'Truth Check mismatch on a registered number', action: 'check', why_matters: 'A number on the portal disagrees with its own source — the page beside it cannot be trusted until this is resolved.' },
 A17: { sev: 'low', cool: 21, text: 'pattern changed: hourly / slot / weekday shape diverged for 3 days', action: 'check', why_matters: "The listing's hourly and weekday shape has shifted — the schedule and bids tuned to the old pattern may now be wrong." },
 A18: { sev: 'medium', cool: 7, text: 'diminishing returns: spend/day up ≥ 15 % while ROAS fell, two weeks running', action: 'reduce', why_matters: 'Each extra pound is buying less back two weeks running — spend is scaling past the point where it pays.' },
 A19: { sev: 'medium', cool: 7, text: 'ROAS target at risk: 30-day ROAS more than 0.5× below target with under 14 days to the checkpoint', action: 'check', why_matters: 'The account is drifting below its ROAS target with little time left to correct before the checkpoint.' },
 /* 31 Oct, the two the peak switch could not raise for itself. The job runs every quarter hour and
 writes only to its own apply log, so until now the two ways it can fail quietly had no reader at
 all: an hour it was meant to switch at that came and went with nothing written down, and a change
 eBay took and then went on reading the other way round. Severity is decided per finding rather
 than per rule: on an account whose own live switch is on these are real ads in the wrong state and
 real money, so they read high; on every other account nothing was ever sent and the finding is a
 fault in the record, so it reads medium. */
 A20: { sev: 'medium', cool: 1, text: 'peak hours: an hour this listing switches at passed with nothing sent and nothing written down', action: 'check', why_matters: 'The hours only do their work if something happens at each one, so a boundary that passed in silence means the ad very likely ran, or stayed off, through hours nobody chose for it.' },
 A21: { sev: 'medium', cool: 1, text: 'peak hours: eBay goes on reading the ad the other way round after the switch was sent and accepted', action: 'check', why_matters: 'The change was accepted and the ad is still in the old state, so the spend is running against a state nobody asked for and the next switch will be decided from a belief that is wrong.' },
 /* 31 Oct, §3. The pattern engine's own way of being wrong, and the only one it cannot see for itself:
 it wrote the schedule, so it believes it. Medium whatever the account's live switch says, because on
 an account that only writes down what it would have sent the finding is still the right one to fix
 before that switch is ever turned on. */
 A22: { sev: 'medium', cool: 1, text: 'peak hours: the ad was off through an hour this listing would normally sell in', action: 'check', why_matters: 'The pattern says this listing sells in that hour and the schedule, or a hold somebody set, had the ad off through it, so a sale that would have come was paid for with a saving nobody wanted.' },
 /* 31 Oct, §5. The reading of today's figures, going quiet. Every figure on this tool
 that says "today" stands on it, and nothing else in the portal would ever have said so: a page
 whose stamp quietly stopped moving reads exactly like a quiet trading hour. High, because while
 it is quiet nobody is looking at today at all, and the switching is deciding on a stale picture.
 The limit is the red one from the freshness settings, so the alert and every badge on every page
 cross at the same minute and the figure is never written into these words. */
 A23: { sev: 'high', cool: 1, text: 'today\'s figures: the reading of eBay\'s running total has gone past its own limit without a single sample landing', action: 'check', why_matters: 'Everything this tool says about today is that reading, so while none is landing the spend, the hour curve, the peak figures and the switching are all deciding on a picture older than the clock printed beside it, and nobody is being told.' },
}
```
 — why_matters (Phase 4 big update): a plain sentence per rule on why it costs or makes money, shown on the Alerts card beside what / where / do / urgency. A unit test asserts all 21 rules carry one. The profit-based rules read real profit (Sales Analysis law) — A02 is the item-profit rule; no rule text says 'est. ad profit' any more.
- `ADTOOL_REGISTER_P5` = 
```js
[
 ['ALERT_RULES', 'The alert rules', 'Twenty-three things worth telling someone about, each with how serious it is and how long it has to wait before saying it again. An alert stays open while it is still true, closes when it stops being true, and cannot repeat inside its waiting time.', 'adtool_listing_day, campaigns, campaign_ads, adtool_stages, adtool_regimes, adtool_peak_schedule, adtool_intraday_ticks, validation_runs, ad_report_tasks, portal_config', 'Every hour', 'Tested against three known cases, held privately in the settings'],
 ['REPORT_YESTERDAY', 'Yesterday\'s report', 'For the company and for each account: spend, sales from ads, ROAS and the expected gain from the ads against the last seven days and against the same weekday a week ago, with orders and profit, how the hours compared with the usual shape, the best and worst listings, and a short list of what changed.', 'adtool_listing_day, adtool_listing_hour, adtool_profiles, adtool_campaign_ad_events', 'Every morning, and caught up through the day if it falls behind', 'Three mornings running with no help by hand'],
 ['ROAS_LADDER', 'ROAS target, and what you can change to reach it', 'The gap between the ROAS you have and the ROAS you want, and the five things you could change to close it, each worked out on the last 30 days with its assumptions printed beside it. Cuts only, never raises.', 'adtool_listing_day, adtool_listings', 'Every morning', 'The numbers were checked by hand over a fixed past period'],
 ['BUDGET_CAPPED_DAY', 'Days a listing ran out of budget', 'A day whose first reading already showed the campaign\'s whole daily budget spent, with clicks flat after it. The ad stopped early.', 'adtool_ads_intraday, campaigns', 'Every morning, for yesterday', 'Counted on the Data health page'],
]
```

- `ADTOOL_REGISTER_P6` = 
```js
[
 ['DECISION', 'What to do with a listing today', 'The first rule that fits wins: stop, reduce, push, or leave it alone. It is decided on real profit, weighing what today is expected to earn, the last seven days and yesterday. A stop is never called certain while orders in the period are not costed yet and could still turn the loss around. Suggestion only, nothing is sent to eBay.', 'adtool_listing_day, adtool_profiles, adtool_stages, adtool_cap_days, campaign_ads', 'Twice a day, late evening and early morning', 'A fortnight of suggestions scored against what really happened'],
 ['DECISION_SCORE', 'Was yesterday\'s suggestion right?', 'Judged on real profit. A stop or a reduce was right if the day lost money. A push was right if the ad earned comfortably more than it cost and the day made money. Leaving it alone was right if the day was not a loss.', 'adtool_decisions, adtool_listing_day', 'Every morning', 'Yesterday and the last 30 days are both shown on the Stop today page'],
 ['RULE_TRUST', 'How each rule has been doing', 'The share of that rule\'s scored suggestions that turned out right over the last 30 days. A rule doing worse than the general run of listings is put on watch by itself.', 'adtool_rule_scores', 'Every morning', 'Shown on the Stop today page'],
 ['CARRY_FORWARD', 'Does the rule hold up next time?', 'Each Monday the rule is applied to one fortnight and scored on the next, against how all spending listings did over the same period. It is only trusted if it beats that by a clear margin.', 'adtool_listing_day, adtool_carry', 'Every Monday', 'The review found that pausing Tuesdays and Thursdays does not hold up, while cutting listings that lose all week does'],
]
```

- `ADTOOL_ANALYST_PROMPT` = `'You rewrite an advertising summary for a UK eBay seller into clear plain English for a manager who is not an analyst. Rules you must follow exactly: use ONLY the numbers in the text you are given; never add, infer, round differently, or compute a new number; never add advice that the numbers do not state; keep every figure identical including the currency symbol and the times sign; British English; no headings, no bullet points, no emoji; at most four sentences; do not mention that you are a model.'`
- `ADTOOL_APPLY_ENDPOINTS` = 
```js
{
 /* eBay Sell Marketing API v1. Confirmed by adtoolApplyPreflight before any write is enabled. */
 ads_by_campaign: c => 'https://api.ebay.com/sell/marketing/v1/ad_campaign/' + encodeURIComponent(c) + '/ad',
 bulk_status_by_listing: c => 'https://api.ebay.com/sell/marketing/v1/ad_campaign/' + encodeURIComponent(c) + '/bulk_update_ads_status_by_listing_id',
 bulk_bid_by_listing: c => 'https://api.ebay.com/sell/marketing/v1/ad_campaign/' + encodeURIComponent(c) + '/bulk_update_ads_bid_by_listing_id',
 campaign_budget: c => 'https://api.ebay.com/sell/marketing/v1/ad_campaign/' + encodeURIComponent(c) + '/update_campaign_budget',
 /* 20 Dec (PPC Final Rules): a manual campaign's ad groups (read, for the id a status change must carry), and the
 pay-per-sale add/remove by listing id — named here so no job carries a URL of its own */
 ad_groups: c => 'https://api.ebay.com/sell/marketing/v1/ad_campaign/' + encodeURIComponent(c) + '/ad_group?limit=50',
 cps_bulk: (c, remove) => 'https://api.ebay.com/sell/marketing/v1/ad_campaign/' + encodeURIComponent(c) + (remove ? '/bulk_delete_ads_by_listing_id' : '/bulk_create_ads_by_listing_id'),
 /* 23 Dec (owner, Rule 18): a keyword's bid on its own record and a Smart campaign's max CPC */
 keywords_bulk: c => 'https://api.ebay.com/sell/marketing/v1/ad_campaign/' + encodeURIComponent(c) + '/bulk_update_keyword',
 bidding_strategy: c => 'https://api.ebay.com/sell/marketing/v1/ad_campaign/' + encodeURIComponent(c) + '/update_bidding_strategy',
}
```
 — ADTOOL-P8-PURE-BEGIN
- `ADTOOL_KW_REPORT_ENDPOINTS` = 
```js
{
 task: () => 'https://api.ebay.com/sell/marketing/v1/ad_report_task',
 task_of: id => 'https://api.ebay.com/sell/marketing/v1/ad_report_task/' + encodeURIComponent(id),
 report_of: id => 'https://api.ebay.com/sell/marketing/v1/ad_report/' + encodeURIComponent(id),
}
```
 — 23 Dec (Rule 18): the keyword report's own three URLs — reads and a report-task create, never a campaign write
- `ADTOOL_NEWLIST_HOURS` = `'09-13'` — ---- 29 Nov (owner): NEW LISTINGS JOIN THE MORNING PEAK ---------------------------------------- "Every night at midnight UK standard time pick all new listings made live on the previous day and add them to Morning Peak time." A listing's go-live is eBay's start time, or the day the portal first saw it where eBay gave none. Each one goes on the peak list at the morning hours, switching itself, noted as the rule's own
- `ADTOOL_NEWLIST_PAUSE_KEY` = `'adtool_job_newlist_paused'` — 11 Dec (owner, in Urdu): "the morning peak time we are not running for the next week; until I say so, do not run it again" — the new-listing programme is PAUSED by one key, adtool_job_newlist_paused = 'on'. While it is set, no new listing joins the morning band and no campaign is minted for one; the job still writes a row so job health shows it ran and stood down, and the listings already on the list keep whatever ho
- `ADTOOL_PEAK_OWN_BUDGET` = `'5.00'` — ---- 7 Dec (owner): EVERY LISTING ON THE PEAK LIST GETS AN AD THAT CAN PLAY ---------------------- "Every new listing made live: first put it in its own individual campaign, at most five pounds a listing, then show it here and make sure it plays in the next morning's peak. Then do the same for every listing already on the system that did not play because it was in no campaign." The peak switch can only pause and resu
- `ADTOOL_PEAK_OWN_PREFIX` = `'PK '`
- `ADTOOL_PEAK_OWN_MAX_CPC` = `'0.20'`
- `ADTOOL_FRONTIER_MARKS` = `[6, 5, 4, 3.5]` — ADTOOL-P9-PURE-BEGIN
- `ADTOOL_REAL_MARGIN_SOURCES` = `['portal', 'portal (capped)', 'orders', 'ali cost']`
- `ADTOOL_CARRY_FIX_DAY` = `'2026-09-27'` — adtool_listing_hour rows rolled before this day still carry the first sample's spike inside UK hour 8
- `ADTOOL_HOUR_BASIS` = `'28 d sampled hours'`
- `ADTOOL_HOUR_EXCLUDED_NOTE` = `'UK hour 8 excluded for days before ' + ADTOOL_CARRY_FIX_DAY + ' (the first sample\'s carry sat inside that hour until then); the carry column is never read'`
- `ADTOOL_DOW_LONG` = `['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']`
- `ADTOOL_REGISTER_P9` = 
```js
[
 ['FRONTIER', 'The spending limit', 'Listings that spent, best return first, adding up as you go down the list. It shows how far down you can keep spending before the running return falls below your target, and where the next pound starts losing money.', 'adtool_listing_day, adtool_listing_today, adtool_listings, items_api', 'Worked out when you open the page', 'Tested on worked examples, including where the running return first falls below target'],
 ['RUN_TODAY_VERDICT', 'Run, stop or watch today', 'Stop means the listing lost money on at least three of the last four same weekdays and over the last seven days. Run means it made money, and either this weekday is genuinely its better one or the ad is earning more than it costs. Watch means some orders are not costed yet, or there is too little history, so we cannot say.', 'adtool_listing_day, adtool_listing_today, adtool_profiles, adtool_listings, adtool_listing_week, adtool_decisions, campaigns, campaign_ads', 'Worked out when you open the page', 'Every branch is covered by a test, and the morning suggestion is printed beside the answer rather than merged into it'],
 ['HOUR_BANDS', 'Hours to run, and hours to avoid', 'Each UK hour over the last four weeks, judged only once it has had enough spend to mean anything. An hour to avoid has spent real money and sold nothing; an hour to run sells better per pound than the listing\'s usual. Neighbouring hours are shown as one stretch. A suggestion only, as eBay cannot schedule ads by the hour.', 'adtool_listing_hour, adtool_ads_intraday (sampled)', 'Worked out when you open the page', 'The thresholds and the way neighbouring hours join up are covered by tests'],
]
```

- `ADTOOL_LIVE_AD_SQL` = `"SELECT ca.listing_id AS item_id, ca.campaign_id, c.account, c.name, c.status AS c_status, c.funding_model, c.budget, ca.ad_status, ca.bid_pct, c.bid_pct AS c_bid, ca.ad_records, ca.synced_at AS ad_synced_at, c.ads_synced_at, ia.status AS l_status FROM campaign_ads ca JOIN campaigns c ON c.account = ca.account AND c.campaign_id = ca.campaign_id JOIN items_api ia ON ia.item_id = ca.listing_id WHERE (c.status LIKE '%RUNNING%' OR c.status = 'ENDING_SOON') AND NOT EXISTS (SELECT 1 FROM portal_config pc WHERE pc.key = 'adtool_boost_campaign_' || ca.campaign_id AND pc.value = 'on') AND ia.status = 'ACTIVE' AND ((c.funding_model = 'COST_PER_CLICK' AND (ca.ad_status = 'ACTIVE' OR ca.ad_status IS NULL OR ca.ad_status = '')) OR (c.funding_model <> 'COST_PER_CLICK' AND COALESCE(ca.ad_status, '') <> 'ARCHIVED'))"` — 16 Nov: it carries c.status as c_status now, and ia.status as l_status. Not one row this SQL returns has changed; what changed is that every row can be put through the SHARED rule (liveMembershipRow, through adDupVerdict) by the pages that read it, instead of each page having to take "this SQL already decided" on trust and then counting its rows its own way. The cost-per-sale leg names the model it excludes rather th
- `ADTOOL_SALE_DEFAULTS` = `{ discount_pct: 5, days: 14, batch_weekday: 5, min_profit: 1 }` — ---- THE FRIDAY BATCH (the owner's request, 6 November 2026) --------------------------------- "Every Friday, every week, we will run a new sale event for 14 days. Every listing that is eligible is entered by hand into that event and the event runs." WHY A BATCH ON ONE NAMED DAY, AND NOT THE WHOLE SHOP. Under a whole-shop (INVENTORY_ANY) event eBay enrols a listing the moment it judges it eligible, so a listing that 
- `ADTOOL_SALE_CONFIG_KEYS` = 
```js
{
 discount_pct: 'adtool_sale_discount_pct', days: 'adtool_sale_days',
 batch_weekday: 'adtool_sale_batch_weekday', min_profit: 'adtool_sale_min_profit',
}
```

- `ADTOOL_SALE_RESTRICTION_DAYS` = `14` — eBay's own two numbers, and NOT settings: the team cannot change either, so neither is offered as one. The restriction is the 14 days a listing waits after leaving a sale or moving its price; 45 days is the longest an event may run, which is what the length setting is clamped to.
- `ADTOOL_SALE_MAX_DAYS` = `45`
- `ADTOOL_SALE_WEEKDAYS` = `['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']`
- `ADTOOL_SALE_VERDICTS` = `['loses', 'thin', 'unknown', 'worth it']` — WORST FIRST. This order is the whole point of the sort: a listing that loses money under the discount has to be in front of the person entering the batch, not below the ones that pay.
- `ADTOOL_SALE_BATCHES_AHEAD` = `4` — this batch day and the three after it
- `ADTOOL_SALE_COHORT_CAP` = `600` — how many listings already in a sale get the before-and-after comparison in one read. The cohort travels in the statement itself, so it is bounded for the same reason the peak cohort is, and the page says when it has been cut off rather than quietly answering for part of the shop.
- `ADTOOL_SALE_PENNY` = `0.011` — "within a penny", with room for the rounding either side of it
- `ADTOOL_SALE_SKIP_REASONS` = `['cooldown', 'revised', 'too_new', 'eligible_but_skipped']` — the reasons, in the order they are reported, and the words each one prints
- `ADTOOL_SALE_SKIP_WORDS` = 
```js
{
 cooldown: 'left a sale too recently',
 revised: 'really revised too recently',
 too_new: 'listed too recently',
 eligible_but_skipped: 'eBay’s own reason is not known',
}
```

- `ADTOOL_SALE_SKIP_SHORT` = `{ cooldown: 'cooldown', revised: 'revised', too_new: 'too new', eligible_but_skipped: 'reason not known' }`
- `ADTOOL_TRADE_XML_FIELDS` = `['xml', 'body', 'request', 'request_xml', 'xml_body', 'requestXml']` — ---- THE TRADING REQUEST'S OWN SHAPE (the 6 November GetItem failure, found 10 November) ------- WHAT WAS HAPPENING. Trading GetItem through the key route answered eBay error 21359, "Input transfer has been terminated because your request timed out", on every account and every item, with and without an OutputSelector, while the GetItem the listing sync and the video sweep make succeeded all day long. Those two build 
- `ADTOOL_REGISTER_P10` = 
```js
[
 ['SALE_MEMBERSHIP_DAY', 'Whether a listing was in a sale event, day by day', 'One row a day for every active listing on an account running a sale. A listing is in the sale when the event names it, or when the event covers the whole shop and the listing is active, in which case eBay never tells us it left. The discount comes from what buyers actually paid that day where there was an order, otherwise from the event\'s own wording. All of it watched, never asked of eBay.', 'promotions, items_api, adtool_orders, adtool_price_day', 'Every hour, writing only what changed', 'Tested on paid against listed prices, and on the whole-shop, named-list and not-in-sale cases'],
 ['SALE_TIMELINE', 'A listing\'s own sale-event history', 'When it went into a sale, when it came out, and the earliest it can go into another one. eBay makes a listing wait fourteen days after leaving a sale, and fourteen days after any price change, so the later of those two is the date shown. A whole-shop sale never shows a listing leaving, because eBay does not tell us.', 'adtool_sale_membership_day, adtool_price_day', 'Every hour, working through the fleet a few hundred listings at a time', 'Tested on a worked example, on a whole-shop item, and on a price change during a live event'],
 ['SALE_TASKS', 'Sale-event tasks', 'A task opens when a listing first becomes able to join a sale again, and another when a running event is about to end with nothing lined up to follow it. Marketing marks a task done or dismissed on the Sale events page, and every action is logged.', 'adtool_sale_timeline, promotions', 'Every hour', 'The history that drives the task is covered by tests'],
 ['SALE_ELIGIBLE_ON', 'In a sale now, and when it can join one', 'Yes or no for today, and a date for the next time this listing can join a sale. Both are what we have watched happen, accurate to the day. For a whole-shop sale eBay never tells us a listing left, so the date falls back on fourteen days after its last price change.', 'adtool_sale_membership_day, adtool_sale_timeline', 'Read when you open the page', 'The page itself states that it is accurate to the day, and says what a whole-shop sale hides'],
 /* the owner's request of 6 November 2026: the weekly batch, the money beside it, and the date a
 listing comes round again. Each row is named here so the tag on its block opens this note and
 not the whole register. No setting's value is written into any of them: the page prints the
 figures in force, and these say which figure a number came from. */
 ['SALE_BATCH', 'The weekly batch of listings to enter', 'Once a week, on the day Management picks, every listing that can join a sale is gathered into one batch and entered by hand, so each of them gets the full run of the event. Left to a sale that covers the whole shop, eBay adds a listing the moment it can join, which can leave it in the sale for a day or two before the event ends. Each listing is placed on the first batch day on or after the date it can next join, and the page shows the batch coming and the three after it.', 'items_api, adtool_listings, adtool_sale_timeline, adtool_sale_membership_day, promotions, adtool_price_day, portal_config', 'Worked out when you open the page', 'The batch dates, the grouping and the wording are covered by tests across a whole week, including the day the batch falls on today'],
 ['SALE_PROFIT_AFTER', 'Profit on a listing at the sale price', 'What one unit of this listing earns today, and what one unit would earn at the sale price. The supplier cost does not change in a sale. The price does, and so do the fees eBay charges as a share of it, which is the whole of the difference. The earnings today come from the portal where somebody has recorded them, otherwise from this listing\'s own orders, otherwise from the supplier cost, otherwise from the fleet\'s usual share of a price, and the page says which of those it used. Where none of them is known the page says not known and puts no figure in its place.', 'adtool_listings, items_facts, adtool_orders, portal_config', 'Worked out when you open the page', 'Tested against the way the sales books work profit out, including a sale of nothing at all, a listing with no known earnings and the money a discount takes off a unit'],
 ['SALE_NEXT_ELIGIBLE', 'When a listing can next join a sale', 'For a listing in a sale now: the day its event ends, and then the fourteen days eBay makes it wait before it may join another. For a listing not in one: the later of fourteen days after it last moved its price and fourteen days after it last left a sale. Either way the page then shows the first batch day on or after that date, because that is the day somebody would actually enter it.', 'adtool_sale_timeline, adtool_sale_membership_day, adtool_price_day, promotions', 'Read when you open the page', 'Tested on a listing in a sale, one waiting out the fourteen days, and one with no price record to read'],
 /* the owner's brief of 10 November: what being in a sale actually means, the clocks that ignore
 the sale's own price moves, the two cohorts and the check the morning after a batch. Each is
 named here so the tag on its block opens this note and not the whole register. */
 ['SALE_ON_SALE', 'Whether a listing is really in a sale', 'An event naming a listing is not a listing in a sale: eBay silently leaves out whatever it judges ineligible. One account listed the same hundred and fifty in two events; eBay took eleven under one, one under the other. So a listing counts as in a sale on evidence only: the price record shows today\'s price as the price held before the event, less the discount, to the penny; or a buyer paid that figure; or eBay names the event on it. Otherwise it was skipped, and the reason is our own clock: it left a sale too recently, was really revised too recently, was listed too recently, or every clock is clear and eBay\'s reason is not known.', 'adtool_sale_membership_day, adtool_price_day, adtool_orders, promotions, items_api', 'Every hour, writing only what changed', 'Tested on the hundred and fifty listed in two events on one account, on a listing whose everyday price merely looks sale-shaped, on a buyer\'s own paid price, on eBay\'s own answer in both directions, and on each of the four reasons'],
 ['SALE_PRICE_STEPS', 'The sale\'s own price moves are not price changes', 'eBay multiplies a price by one less the discount when a listing joins a sale, divides it back when it leaves, and moves the revision stamp the day it enrols it. Read as price changes, those restart the very clock the sale caused, so a listing nobody touched waits a fortnight for nothing. Every step in the price record is labelled instead: joining, leaving, a real change, or no change. Only a real change restarts the clock, and a stamp on a joining or leaving day is not a revision. A listing can next join fourteen days after leaving a sale, after its last real change, or after it went up, whichever is latest.', 'adtool_price_day, adtool_sale_timeline, items_api', 'Every hour, with the timeline', 'Tested on the enrolment stamp one whole account carried on a single day, on a real change made during a live event, and on a price that held'],
 ['SALE_COHORTS', 'The two cohorts and the freeze rule', 'A listing is in a sale for the event\'s length, then waits out eBay\'s restriction, so it is on sale for that length of every length-plus-restriction days and no more. One batch of everything eligible would put the whole shop in and take it out together, leaving nothing on sale for half of each cycle. So the listings that can go in are split: the better-selling half by units over thirty days goes in on the nearer batch day, the rest a batch later, each returning after its own restriction. Ties break on the item number, so a listing keeps its cohort. The freeze rule: no price or listing change in the restriction before its turn, or during it.', 'adtool_sale_timeline, adtool_price_day, adtool_listing_day, portal_config', 'Worked out when you open the page', 'Tested on the split, on the dates each cohort returns, on a listing held by its own clock, and on the order the best sellers come in'],
 ['SALE_MORNING_AFTER', 'Entered against on sale, the morning after', 'A batch is entered by hand on eBay and recorded here. The next day\'s membership check says what eBay actually did with it, and the two are printed side by side with the difference named: how many were entered, how many are in the sale, how many eBay left out and the reason our clocks give for each. A listing the check has not reached yet is counted apart from the ones eBay left out, because "eBay left it out" and "we have not looked yet" are different statements and only one of them is somebody\'s fault.', 'portal_config, adtool_sale_membership_day', 'Read when you open the page, against the membership written every hour', 'Tested on a batch every listing of which went in, on one eBay part-filled, and on a record written today that nothing has checked yet'],
]
```
 — ---- Phase 5 schema: the three observed sale-event grains (plan §3, big update 27 Sep 2026) ---- Written by the EXISTING marketingSync behind adtool_sale_snapshot='on' (no second cron). Every column that a missing brief field needs is one nullable/defaulted column here; nothing is sent to eBay.
- `ADTOOL_IMPRESSIONS_FROM` = `'2026-09-18'` — adtool_ads_daily.impressions is only populated from this day (campaign_truth on)
- `ADTOOL_REGISTER_P11` = 
```js
[
 ['CPC_LISTINGS', 'Ads running', 'Every listing with a live pay-per-click ad, and for the period you choose: what it spent, its clicks, the sales and units that came through the ad, its orders and sales across all channels, and its profit. Also the units it sold over the last week, fortnight and month, the ad cost as a share of ad sales, the average cost of a click, how many clicks turn into a sale, and ROAS. The totals never carry a profit figure.', 'campaign_ads, campaigns, items_api, adtool_listing_day, adtool_listing_today, adtool_ads_daily, items_facts, adtool_orders', 'Worked out when you open the page', 'The ratios and their zero cases are covered by tests, and the totals are checked for carrying no profit figure'],
 ['CPC_POST', 'Ads stopped', 'Listings whose pay-per-click ad is paused, archived or gone, and how they sold afterwards. The thirty days before the ad stopped are shown against the days since, so you can see whether the sales held. Where we cannot tell when the ad stopped, the page says so rather than guessing.', 'campaign_ads, campaigns, adtool_campaign_archive, adtool_campaign_ad_events, items_api, adtool_listing_day, adtool_ads_daily, items_facts, adtool_orders', 'Worked out when you open the page', 'Shares the tests for Ads running, and the exclusion of listings whose ads are still live is checked'],
 ['ADV_OVERVIEW', 'Advertising overview', 'Day by day for the company or one account: spend, sales from ads, ROAS, the cost of a click, how many clicks turn into a sale, ad units, orders and units. Then the last week against the week before and the last ten days against the ten before, each with the change and which way it went. Profit appears only as counts of listings making and losing money, never as a company total.', 'adtool_scope_day, adtool_listing_week, items_api', 'Worked out when you open the page', 'The comparisons and their zero cases are covered by tests, and the counts are checked for carrying no company profit figure'],
 ['WARM_HOURLY', 'Preparing the slow pages in advance', 'Once the hourly figures are in, the pages that take longest to build are worked out ahead of time and kept, so the first person to open one gets it straight away instead of waiting. Anything that would take too long is skipped and counted.', 'ROUTES (the pages above), env.HOT (KV)', 'Every hour, after the figures land', 'A note records which pages were prepared and which were skipped for time'],
]
```

- `ADTOOL_PAGES_WARM` = 
```js
[
 ['adtoolPeak', {}], ['adtoolPlan', { period: 'd30', cohort: 'peak' }], ['adtoolCommand', { cohort: 'peak' }],
 ['adtoolItemCampaigns', {}], ['adtoolItemCampaigns', { state: 'multi' }], ['adtoolItemCampaigns', { state: 'none' }],
 ['adtoolRunToday', {}], ['adtoolReport', {}], ['adtoolSales', {}]]
```
 — Each entry is what the page sends on its first open (adtKvCanon folds the spellings). The hourly warm above keeps the pages whose answer cannot move between two rollups; these are the ones that can — the peak list and its Overview blocks, Where each listing advertises (three lists), Running today, the morning report and the sale events — and a page nobody has read for ADTOOL_PAGES_WARM_DEMAND_MS is left alone, becaus
- `ADTOOL_PAGES_WARM_DEMAND_MS` = `6 * 3600000` — warmed while somebody has read the page inside this window
- `ADTOOL_PAGES_WARM_BUDGET_MS` = `200000` — inside its own five minutes, with room for the next tick
- `ADTOOL_INNER_MEMO` = `new Set(['adtoolPeak', 'adtoolItemCampaigns', 'adtoolDepts', 'adtoolCampaignBoard', 'adtoolCampaignListings', 'adtoolChangeDay', 'adtoolVideoBoard', 'adtoolListing'])`
- `ADTOOL_DEPT_DEFAULTS` = `{ new_days: 14, scale_sold: 20, top_30d: 30, grow_pct: 20, fall_pct: 30, min_move: 2, day_cap: 3, new_week_cap: 10 }` — ADTOOL-P13-PURE-BEGIN
- `ADTOOL_DEPT_CONFIG_KEYS` = 
```js
{
 new_days: 'adtool_dept_new_days', scale_sold: 'adtool_dept_scale_sold', top_30d: 'adtool_dept_top_30d',
 grow_pct: 'adtool_dept_grow_pct', fall_pct: 'adtool_dept_fall_pct', min_move: 'adtool_dept_min_move',
 day_cap: 'adtool_dept_day_cap', new_week_cap: 'adtool_dept_new_week_cap',
}
```

- `ADTOOL_DEPT_ORDER` = `['new', 'top', 'scaling', 'declining', 'average']`
- `ADTOOL_DEPT_NAMES` = `{ new: 'New listing', top: 'Top listing', scaling: 'Scaling listing', declining: 'Declining listing', average: 'Average listing' }`
- `ADTOOL_REGISTER_INTERNAL` = 
```js
{
 EST_AD_PROFIT: 1, PROFIT_ITEM_ONLY: 1, KV_PAGE_CACHE: 1,
 PARITY_FLEET: 1, PARITY_WEEKDAY: 1, PARITY_ACCOUNT_WEEKDAY: 1, PARITY_DATE: 1, PARITY_LISTING: 1,
}
```
 — Register entries that document the plumbing rather than a number a seller reads. The register view hides these; they are NOT deleted, because the checks and the tests refer to them by name.
- `ADTOOL_REGISTER_P13` = 
```js
[
 ['DEPARTMENTS', 'Advertising departments, and the spend caps on them', 'Every active listing lands in one of five places, read in order: new for its first days, top if it sold more than the top figure in the last 30 days, scaling if it is over the scaling figure since listing and up on the 30 days before, declining if it has sold before and is down, and average for everything else. A rise or a fall must clear both a percentage and a whole number of units, so a one unit wobble moves nothing. Spend is checked against the daily cap, and the weekly cap for a new listing, on what was spent and on what the campaign budget is set to.', 'items_api, adtool_listing_day, adtool_orders, campaigns, campaign_ads', 'Once a day is enough. The sales and spend behind it only move when the previous day lands, and ages turn over at midnight', 'Unit tests: every department from a worked example, the day and unit edges, a collapse in sales staying out of average, and the five together placing every listing exactly once'],
]
```

- `ADTOOL_REGISTER_P14` = 
```js
[
 ['CAMPAIGN_BOARD', 'Campaign and account totals for a period', 'Spend, clicks, units from ads and sales from ads for every campaign and every account over the period you pick. Where eBay\'s daily report is held per campaign it is used as it stands. Where it is not, a campaign\'s money is added up from the listings inside it and the page says so. Account and company totals always count a listing once.', 'campaigns, campaign_ads, adtool_ads_daily, adtool_listing_day, adtool_listing_today, items_api, portal_config', 'Worked out when you open the page, and held for a couple of minutes', 'Unit tests on worked examples: one listing in one campaign, one listing in two, a campaign with nothing in it, and a daily budget shared across its listings'],
 ['CAMPAIGN_OVERLAP', 'Listings advertised in two campaigns at once', 'How many listings are being advertised in more than one campaign right now, out of all the listings being advertised, and how much spend the campaign column therefore repeats. The repeat is measured off the campaign rows exactly as they are printed, less the company total exactly as it is printed, so subtracting it from the column always lands on the total. A listing held by a stopped campaign is counted down the column by it even though its ad there is not live, which is why the repeat is not the count of live ads.', 'campaign_ads, campaigns, items_api, adtool_listing_day', 'Worked out with the campaign totals', 'Unit tests: the repeat equals a listing\'s spend once where it sits in two campaigns and twice where it sits in three, and the column less the repeat equals the total in every worked example, the stopped campaign included'],
 ['CAMPAIGN_LISTINGS', 'The listings inside one campaign', 'Every listing in the campaign with its own spend, clicks, units from ads, sales from ads, return on ad spend and cost per click over the period, whether its ad is running or stopped, the ad rate on it, and whether the same listing is also running in another campaign.', 'campaign_ads, campaigns, items_api, adtool_listing_day, adtool_listing_today', 'Worked out when you open a campaign', 'The listings add back up to the campaign total above them'],
 ['ITEM_CAMPAIGNS', 'Which campaign each listing is in', 'Every active listing with the campaign or campaigns advertising it right now, and the listings in none. Being advertised means a running campaign, an active listing, and an ad that is neither stopped nor put away, which is the same test every other advertising page uses.', 'campaign_ads, campaigns, items_api, adtool_listing_day', 'Worked out when you open the page, and held for a couple of minutes', 'The three groups add up to the active listing count, counted again straight from the item list'],
 ['CAMPAIGN_BUDGET_SHARE', 'A campaign\'s daily budget per listing', 'A daily budget belongs to the campaign and is shared by every listing inside it, so it is divided by the listings sharing it before it is set against the figure allowed for one item a day. A budget shared by forty listings leaves each one a fraction of it; the same budget shared by four does not.', 'campaigns, campaign_ads, portal_config', 'Worked out with the campaign totals', 'Unit tests on both of those worked examples, on a budget stored as text, and on the allowed figure being changed'],
]
```

- `ADTOOL_ITEM_CAMPAIGNS_PERIOD_CHUNK` = `500` — the ceiling the By period cohort is cut into pieces of on Where each listing advertises. The same number the Peak page and Entire live listings use, so the read is the same shape on all three.
- `ADTOOL_AD_STATES` = `['', 'EXISTS', 'ACTIVE', 'PAUSED', 'ARCHIVED', 'REMOVED', 'GONE']` — 16 Nov: GONE joins the vocabulary. It is the state the sync stamps on every ad of a campaign eBay has deleted, written just before those ad rows go, so a listing's history can still say what it was in and when that campaign left.
- `ADTOOL_CHANGE_STOPPED_KINDS` = `['ad_paused', 'ad_archived', 'ad_removed', 'campaign_paused', 'campaign_ended', 'campaign_removed']`
- `ADTOOL_CHANGE_ACTIVATED_KINDS` = `['ad_resumed', 'ad_added', 'campaign_started', 'campaign_created']`
- `ADTOOL_PEAK_DEFAULTS` = `{ share: 0.5, min_units: 10, window_days: 28 }` — ---- pure: peak times only ----
- `ADTOOL_PEAK_CONFIG_KEYS` = `{ share: 'adtool_peak_share', min_units: 'adtool_peak_min_units' }`
- `ADTOOL_SLOT_NAMES` = `['night', 'morning', 'afternoon', 'evening']`
- `ADTOOL_SLOT_PHRASE` = `['at night', 'in the morning', 'in the afternoon', 'in the evening']`
- `ADTOOL_SLOT_CLOCK` = `['midnight and 06:00', '06:00 and noon', 'noon and 17:00', '17:00 and midnight']`
- `ADTOOL_REGISTER_P15` = 
```js
[
 ['CHANGE_DAY', 'What a day means on the change pages', 'Yesterday and today are UK days. The moment a change was seen is stored against the clock in Greenwich, which the London clock runs an hour ahead of through the summer, so each day is read between the two moments that day really began and ended rather than cut at a fixed hour. The day the clocks go back is twenty five hours long and all twenty five are read. Times beside a row are printed on a London clock.', 'adtool_campaign_ad_events, campaign_events', 'Worked out when you open the page, and held for a minute so today keeps moving', 'Unit tests on a summer day, a winter day and the day the clocks go back, and the morning report counts its own line the same way'],
 ['CHANGES_STOPPED', 'Ads and campaigns stopped on a day', 'Every ad that was paused, put away, or taken out of its campaign on the day you pick, and every campaign that was paused, ended, or taken off eBay. A pay-on-sale ad carries no state of its own, so for those the change recorded is joining or leaving the campaign rather than a pause. Each row names the account, the listing, the campaign, the state before and after, and the time it was seen. Two campaign figures are counted and the page names each: how many of the changes were at campaign level, and how many campaigns the day\'s changes landed in at all, counted once each.', 'adtool_campaign_ad_events, campaign_events, campaigns, campaign_ads, items_api', 'Worked out when you open the page', 'Unit tests put every pair of before and after states on exactly one of the two pages, or on neither'],
 ['CHANGES_ACTIVATED', 'Ads and campaigns made active on a day', 'Every ad that was resumed or newly added to a campaign on the day you pick, and every campaign that was started or created. A campaign eBay marks as ending soon is still running, so moving in or out of that marking is neither a start nor a stop. An ad that appears already paused is an addition that is not running, so it is on neither page. Two campaign figures are counted and the page names each: how many of the changes were at campaign level, and how many campaigns the day\'s changes landed in at all, counted once each.', 'adtool_campaign_ad_events, campaign_events, campaigns, campaign_ads, items_api', 'Worked out when you open the page', 'Shares the tests for the stopped page, including that no change can land on both'],
 ['CHANGE_WHO', 'Who made a change', 'eBay never says who changed an ad, only that its answer differs from the one we last saw. A change is put down to the portal only where the portal\'s own record of what it SENT matches it: same account, same listing or campaign, same day, and an instruction pointing the same way. Refused: a record for another listing, one pointing the other way, and anything written down but never sent, whether the account\'s live switch was off or a daily limit held it. What the tool wanted that morning is a separate column. Everything else says it was changed on eBay and that the portal cannot see who. Nobody is ever guessed.', 'adtool_campaign_ad_events, campaign_events, adtool_apply_log', 'Worked out with the rows', 'Unit tests refuse a same day record for a different listing, for the opposite direction, and for anything that was written down but never sent'],
 ['CHANGE_BEFORE', 'What a listing was doing before the change', 'For every listing in the list: what it spent a day, and the units it sold a day, over the seven finished days before the day you are looking at, with its return on ad spend across that week. The spend is the figure already held for each day, which includes the fee charged on clicks, so nothing is added on top of it. Days with no row simply do not count towards the average.', 'adtool_listing_day', 'Worked out with the rows', 'The seven day figures match the same listing opened on its own page'],
 ['CHANGE_ARCHIVE', 'The last fourteen days of changes', 'How many stops and how many starts fell on each of the last fourteen UK days, newest first, with a zero on a day nothing happened. Counted by reading the before and after states exactly as the rows themselves are read, so a day in this list and the same day opened as a page always agree.', 'adtool_campaign_ad_events, campaign_events', 'Worked out when you open the page', 'Unit tests on fourteen entries newest first, zeros on empty days, and a count that matches the rows'],
 ['PEAK_SUGGESTED', 'Listings that sell in one part of the day', 'A listing whose ad is live now, which sold at least the number of units set for it over the last four weeks, and which sold most of those units inside one part of the day: night, morning, afternoon or evening. Both the number of units and the share needed are figures a manager can change, and the page prints the ones in force rather than fixed ones. Being advertised means the same thing here as on every other advertising page.', 'campaign_ads, campaigns, items_api, adtool_listing_slot, adtool_listing_hour, adtool_listing_day', 'Worked out when you open the page, and held for a couple of minutes', 'Unit tests on worked examples either side of both figures, and on the figures themselves being changed'],
 ['PEAK_OFF_PEAK_SPEND', 'What a listing spends outside its own hours', 'The money a listing spent in the sampled hours that fall outside the stretches it actually sells in, over the last seven finished days. The first reading of each day is a running total since midnight and belongs to no hour of trading, so it is never counted. The stretches are the same ones the running page shows, by the same rule and just as advisory, because eBay cannot run an ad by the hour. It is part of the sampled hours, never of the whole week: the page prints the sampled total it sits inside and the full day figure apart from it, and the day figure is always the larger.', 'adtool_listing_hour, adtool_listing_day', 'Worked out with the suggested list', 'Unit tests leave out every hour inside a selling stretch and never count the first reading of a day'],
 ['PEAK_MANUAL', 'The peak hours work list', 'The listings somebody has put on the peak hours list by hand, with the hours they wrote beside it, their note, who added it and when. The hours are a working instruction, not a timer kept on paper: every quarter hour the system reads each row set to switch itself against its own hours and puts the ad right. That is sent to eBay only for an account whose own live switch is on, and written down as a would-send for every other account. Hours it cannot read are refused as they are typed. Taking a listing off keeps its row, with who took it off and when, so the list can be read back afterwards.', 'adtool_peak_items, items_api, campaigns, campaign_ads, adtool_listing_day, adtool_listing_slot, adtool_apply_log, portal_config', 'As soon as somebody adds or removes one, and every quarter hour for the switching', 'The two lists and the overlap between them are counted straight from the rows on the page, and the apply log is read back against eBay on the first account switched on'],
]
```

- `ADTOOL_CHANGE_ROW_CAP` = `400` — ---- Stopped yesterday / Activated today: one compute, one direction at a time ----
- `ADTOOL_CHANGE_ARCHIVE_DAYS` = `14`
- `ADTOOL_PEAK_SUGGEST_CAP` = `200` — ---- Peak times only: the list the figures suggest, and the list people keep by hand ----
- `ADTOOL_ALLDAY_HISTORY_DAYS` = `150` — the page's longest window is a custom 120 days (ADT_PERIOD_MAX_DAYS in the shell); 150 covers it with room. The intervals travel as one JSON literal inside the statement (~55 bytes each), so the cap keeps the statement far under D1's size limit; today's members are written first and never trimmed.
- `ADTOOL_ALLDAY_SQL_BYTES` = `62000` — the object form ran live at ~60 KB per statement on 10 Dec
- `ADTOOL_LIVE_SPLIT_CLASSES` = `['on_cpc', 'dynamic', 'no_cpc']`
- `ADTOOL_LIVE_SPLIT_NAMES` = `{ on_cpc: 'On CPC now', dynamic: 'Dynamic', no_cpc: 'Without CPC' }`
- `ADTOOL_POTENTIAL_DEFAULTS` = `{ min_orders: 15, quiet_days: 3 }` — ---- pure: Potential CPC, the list that fills itself ----
- `ADTOOL_POTENTIAL_CONFIG_KEYS` = `{ min_orders: 'adtool_potential_min_orders', quiet_days: 'adtool_potential_quiet_days' }`
- `ADTOOL_POTENTIAL_BUCKETS` = `['already_on_cpc', 'ran_recently', 'too_few_orders', 'eligible']` — F15 (the review): the four counts beside the list are a PARTITION, not four independent tallies. They were counted independently and a listing already on pay-per-click with too few orders was counted twice, so the four could add up to more than the listings they came from and a reader adding them got a number bigger than the fleet. One listing, one bucket, in the order a reader would ask the questions: is it already 
- `ADTOOL_PEAK_SWITCH_CAP` = `600` — 7 Dec (owner): twenty a day ran out by midday on Sir Hasib, Hafiza and Azhar Bhai (39, 50 and 48 listings on the list, two switches each), so morning listings were never turned on and others were never turned off. Two hundred carries every account's list with room for the schedule's extra splits. 20 Dec (owner, PPC Final Rules build note: "no stop blocked by a daily allowance — size allowances"): six hundred. HAFIZA 
- `ADTOOL_PEAK_HOURS_STANDARD` = `'17-22'` — THE STANDARD PEAK HOURS (owner, 7 Nov 2026: "from now on, the peak time listings will start at 5pm and stop at 10pm"). Every row on the by-hand list is held to this by adtoolPeakHoursSet, and the add form opens on it.
- `ADTOOL_PEAK_HOURS_HELP` = `'UK hours as HH-HH, more than one separated by commas: 17-22 means on at 17:00 and off at 22:00, and 22-02 runs through midnight'`
- `ADTOOL_PEAK_ENVELOPE_EDGE_MIN` = `1` — a minute either side of every boundary belongs to the envelope: the reading that decides a 17:00 stop has to be in hand AT 17:00, and the one that closes the evening has to cover 21:59.
- `ADTOOL_PEAK_STOP_CAP` = `60` — 28 Nov (owner): "when the listing was paused just after crossing £2 through the API, why has the wastage built to almost double?" Because the pause was BLOCKED: the stop shared the switching's twenty-a-day allowance, which the hour switches and the reruns had already used by mid-morning, so six of the day's seven stops sent nothing and the ads kept spending. A stop that saves money now has an allowance of its own, co
- `ADTOOL_PEAK_GRACE_MIN` = `20` — how long after an hour boundary the job still counts as having acted
- `ADTOOL_PEAK_SETTLE_MIN` = `10` — how long eBay is given to settle before a reading is read as disagreement
- `ADTOOL_PEAK_COHORT_CAP` = `500` — ---- pure: the Peak-time Overview's cohort (owner's brief, 31 Oct, section 2) ---- "Our Overview already exists. We need a replica of it on a smaller level, where the only focus is the listings that are playing on peak time." The cohort is every listing on the by-hand peak list. A listing counts FROM the UK day it joined and LEAVES on the UK day it was taken off, and everything it did before that stays on the record:
- `ADTOOL_ALLDAY_BEST_UNITS` = `50` — 27 Nov (owner): a best-performing all-day listing has sold this many units through its cost-per-click ads, over its recorded history, with a CPC ad still live
- `ADTOOL_FRESH_DEFAULTS` = `{ amber_min: 15, red_min: 60 }` — ---- pure: THE ONE FRESHNESS LAW (owner's brief, 31 Oct, §5) -------------------------------- How old an "as of" stamp may be before the tile beside it says so, in minutes. Amber is a badge on a page and nothing more; red is the point at which a person is told, through the alert rule A23. TWO FIGURES, ONE PLACE, AND NOT ONE OF THEM IS TYPED ANYWHERE ELSE. Every page reads both off the answer it is drawing rather than
- `ADTOOL_FRESH_CONFIG_KEYS` = `{ amber_min: 'adtool_fresh_amber_min', red_min: 'adtool_fresh_red_min' }`
- `ADTOOL_SAMPLER_EVERY_MIN` = `2` — THE SAMPLER'S OWN CADENCE, and from 10 November it is TWO figures and not one (the owner: "that system should get updated every 2 minutes"). This one is the cron slot the job actually sits on, so every sentence about the fast half is written from the timer rather than typed beside it.
- `ADTOOL_SAMPLER_QUIET_DEFAULT_MIN` = `5` — AND THE SPACING OUT OF THE PEAK HOURS, which is a figure a manager sets and this is only its fallback. The slot offers a turn every two minutes all day; outside the peak envelope the job takes one only when the last sample is at least this old, so the quiet hours cost eBay no more calls than they did on the five-minute slot the sampler left. A figure nobody has set falls back to the one the sampler ran on for three m
- `ADTOOL_SAMPLER_CONFIG_KEYS` = `{ quiet_min: 'adtool_intraday_every_min_quiet' }`
- `ADTOOL_SAMPLER_RUN_SPLIT_S` = `Math.round(ADTOOL_SAMPLER_EVERY_MIN * 60 / 2)` — WHAT MAKES TWO SAMPLES ONE RUN. The sampler writes one tick per account per family, seconds apart inside the one invocation, and the invocations themselves are five minutes apart. So a tick more than half the cadence after the one before it begins a new run, and everything closer belongs to the run already open. Half, because that is the only split that cannot put two invocations into one run or one invocation into t
- `ADTOOL_SAMPLER_RUNS_SHOWN` = `12`
- `ADTOOL_SAMPLER_ALERT_GRACE_MIN` = `15` — HOW LONG AFTER THE WINDOW OPENS BEFORE SILENCE IS A FAULT. eBay will not accept a same-day report task before midnight on its own Pacific clock, and the first task of the day then has to build before anything can be sampled from it, so the minutes just after the window opens are quiet for a reason. A23 waits this long before it judges, and now the probe says whether it is judging yet from the same figure rather than 
- `ADTOOL_PEAK_PERIOD_KEYS` = `['today', 'yesterday', 'd7', 'd30', 'all']` — ══ EACH LISTING’S OWN BY PERIOD FIGURES, ON THE PEAK PAGE (owner, 2 Nov) ═══════════════════ "In these details of peak time listings, make a bar of product history along with the product details." The table asked for is Product history’s By period table: ad spend, units from ads, ROAS, orders, units, units not from ads and profit, over today so far, yesterday, the last 7 and 30 days and all time. THE HARD RULE IS THA
- `ADTOOL_PERIODS_NOTE` = `'ad spend and units from ads are eBay’s own advertising report; orders, units and profit are the order book, after eBay fees, product cost, ad spend and returns; today is still filling, so today and all time are marked as still updating and the orders we cannot cost yet are counted apart'` — WHERE THOSE FIGURES COME FROM, in ONE sentence, printed once by whichever page shows the table: the Peak page under its by-hand list, the Entire live listings page above its first table. It names no setting and no figure, so it cannot drift from what the reader is looking at, and it is the engine's own words rather than each page's, so the two pages cannot say different things about one set of numbers.
- `ADTOOL_PEAK_PERIOD_FIELDS` = 
```js
[
 ['orders', 'orders', false], ['units', 'units', false], ['revenue', 'revenue', false],
 ['actual', 'actual_profit', true], ['pending', 'pending_cost_orders', true], ['pending_fee_orders', 'pending_fee_orders', true],
 ['clicks', 'clicks', false], ['spend', 'spend', false], ['attr_units', 'attr_units', false], ['attr_revenue', 'attr_revenue', false],
]
```
 — [the window’s own field, the adtool_listing_day column it adds up, whether the column may be NULL]. adtWindowSums reads the three nullable ones through Number() || 0 and the rest as they are, and so does adPeakPeriodAdd; the query COALESCEs the same three, which is the same answer for a number and the same answer for a NULL a migration left behind.
- `ADTOOL_PEAK_PERIOD_MONEY` = `['revenue', 'actual', 'spend', 'attr_revenue']` — the four money columns adtWindowSums rounds to the penny, and only after the ratio is worked out
- `ADTOOL_PEAK_PLAN_DEFAULTS` = 
```js
{ lookback_days: 28, min_days: 14, dead_min_clicks: 5, proven_share: 60, proven_min_orders: 5, min_block_h: 2, plan_time: '23:30', pattern_apply: 'on', stoploss: 'on', stoploss_gbp: 3,
 stoploss_gbp_morning: 2, stoploss_gbp_evening: 3, stoploss_gbp_allday: 5, strikes_max: 3 }
```
 — 27 Nov (owner): the spend rule's limit is now PER BAND — £2 for a morning-hours listing, £3 for an evening one, £5 for a listing advertised all day (not on the list) — and a listing stopped on three days goes into the Rerun box, where only Management can say it runs again.
- `ADTOOL_PEAK_PLAN_CONFIG_KEYS` = 
```js
{
 lookback_days: 'adtool_peak_lookback_days', min_days: 'adtool_peak_min_days', dead_min_clicks: 'adtool_peak_dead_min_clicks',
 proven_share: 'adtool_peak_proven_share', proven_min_orders: 'adtool_peak_proven_min_orders',
 min_block_h: 'adtool_peak_min_block_h', plan_time: 'adtool_peak_plan_time', pattern_apply: 'adtool_peak_pattern_apply',
 stoploss: 'adtool_peak_stoploss', stoploss_gbp: 'adtool_peak_stoploss_gbp',
 stoploss_gbp_morning: 'adtool_peak_stoploss_gbp_morning', stoploss_gbp_evening: 'adtool_peak_stoploss_gbp_evening', stoploss_gbp_allday: 'adtool_peak_stoploss_gbp_allday',
 strikes_max: 'adtool_peak_strikes_max',
}
```

- `ADTOOL_PEAK_PLAN_BOUNDARY_HOURS` = `[6, 12, 17]` — the three cuts between the four parts of the day, which are adtSlot's own cuts and not a second set: the re-evaluation happens where the shape of the day changes.
- `ADTOOL_PEAK_HOLDS` = `['auto', 'on', 'off']` — how a person overrules the pattern for a listing. 'auto' is the schedule, and every row born before this column existed is 'auto', which is exactly how it behaved the day before.
- `ADTOOL_PEAK_SCHEDULE_STATES` = `['ON', 'OFF']`
- `STAFF_DAY_STATUS` = `['present', 'late', 'absent', 'off', 'half']`
- `STAFF_ABS_KIND` = `['informed', 'uninformed', 'sick', 'leave']`
- `STAFF_NOTE_KIND` = `['note', 'praise', 'warning', 'meeting']`
- `STAFF_DOC_KIND` = `['sick', 'leave', 'warning', 'other']`
- `ADTOOL_CHANGE_AUTOMATIC_MIN` = `5` — how close the portal's own send has to be to the change eBay reported for the two to read as one event
- `ADTOOL_COHORTS` = `['peak', 'peak_morning', 'peak_evening', 'all_day', 'video']` — 27 Nov (owner): three more — the peak list's morning-hour listings, its evening-hour listings, and every advertised listing NOT on the list (its ad runs all day). The three new Peak pages ask for them.
- `ADTOOL_COHORT_WORDS` = `'the peak list, its morning and evening listings, the all-day listings off the list, and the listings that carry a video'`
- `ADTOOL_VIDEO_WINDOW_CAP` = `30` — the 18 Oct study's own ceiling on an equal window
- `ADTOOL_VIDEO_WINDOWS` = `[14, 28]` — the two the Decision page's department asks for
- `ADTOOL_VIDEO_DATA_START` = `'2026-05-16'` — the day the engine's order history begins
- `ADTOOL_VIDEO_API_TRUTH` = `'These are listing-level metrics for listings with video. eBay gives us the video IDs on a listing and nothing more: no play count and no watch time, and its traffic and ad reports are per listing, never per video play. Orders, units, revenue, ad spend and profit are daily, so the before and after on those is exact. Views and the click-through rate arrive only as a 7-day and a 30-day window, so a before-and-after on them is shown only where the portal holds a reading from before the video date.'`
- `ADTOOL_VIDEO_DATE_AGREE_S` = `60` — the two signals count as agreeing inside this many seconds
- `ADTOOL_VIDEO_DATE_BOTH` = `'eBay media (thumbnail, expiry agrees)'`
- `ADTOOL_VIDEO_DATE_THUMB` = `'eBay media (thumbnail)'`
- `ADTOOL_VIDEO_DATE_EXPIRY` = `'eBay media (expiry less a year)'`
- `ADTOOL_VIDEO_DATE_REFUSED` = `'refused'`
- `ADTOOL_VIDEO_DATE_SOURCES` = 
```js
[ADTOOL_VIDEO_DATE_BOTH, ADTOOL_VIDEO_DATE_THUMB, ADTOOL_VIDEO_DATE_EXPIRY,
 'media thumbnail', 'item page thumbnail', 'lister record', ADTOOL_VIDEO_DATE_REFUSED, 'unknown date']
```

- `ADTOOL_VIDEO_SWEEP_PER_ACCOUNT` = `120` — the brief's own ceiling
- `ADTOOL_VIDEO_SWEEP_FETCH_CAP` = `700` — fleet-wide, inside one invocation's subrequest budget
- `ADTOOL_VIDEO_SWEEP_DATES` = `40` — DATE LOOKUPS A RUN. Twelve was set when a lookup meant a media read AND, almost always, the public item page behind it at about a megabyte. It does not: eBay's own video record answers with both the thumbnail address and the expiry date, so the normal lookup is ONE small GET and the item page is only ever read when that record gives nothing. Twelve an hour meant the undated tail left by a morning's discovery waited m
- `ADTOOL_VIDEO_RECHECK_DAYS` = `7`
- `ADTOOL_VIDEO_SWEEP_MS` = `40000`
- `ADTOOL_VIDEO_SWEEP_PARALLEL` = `8` — GetItem reads in flight, per account
- `ADTOOL_VIDEO_SWEEP_DATE_PARALLEL` = `4` — date lookups in flight: two reads and ~1 MB each
- `ADTOOL_REGISTER_P16` = 
```js
[
 ['LIVE_SPLIT', 'Every live listing, in one of three places', 'Each listing eBay still shows as active goes in exactly one place: on pay-per-click if it has a live pay-per-click ad; dynamic if it has none of those but is live in a campaign whose rate is a dynamic one; and without pay-per-click if neither. Being advertised means the same thing here as on every other advertising page. The three counts are then checked against a SEPARATE count of the live listings, which is the real check: a listing in two places, or in none, shows up as the three not adding up, and the page says so. The third place counts two kinds apart inside itself: one is advertised on pay-on-sale, the other is not advertised at all.', 'campaign_ads, campaigns, items_api, adtool_listing_day', 'Worked out when you open the page and held for a couple of minutes after a read, while the all-accounts answer is prepared every hour so the page opens at once', 'Unit tests put every pattern of memberships in exactly one of the three, the two kinds of the third add back up to it, and the page’s own line checks the three against the separate active count'],
 ['AD_RATE_DYNAMIC', 'Whether a campaign’s ad rate is a dynamic one', 'A campaign counts as dynamic when eBay says the rate is dynamic, OR when the team’s own name for it says dynamic. Either one alone is enough, and eBay calling the rate fixed does NOT overrule a campaign the team calls dynamic: the fleet has always been run on the naming convention. eBay’s reply is kept exactly as it arrives, with the whole funding reply beside it, so what eBay sent is on record rather than worked out afterwards. Each answer carries which of the two it came from, so a campaign where the name and eBay disagree can be seen rather than guessed at.', 'campaigns', 'Every few minutes, with the campaign list', 'The stored answer read back against eBay’s own campaign screen on a few campaigns of each kind'],
 ['POTENTIAL_CPC', 'Listings worth putting on pay-per-click', 'A listing fills this list by itself when all three hold: it has sold at least the number of times set for it, it is not on pay-per-click now, and nothing has run pay-per-click on it for the last few days. Both figures are ones a manager can change and the page prints the ones in force. The last condition is what stops a listing somebody stopped this morning being suggested straight back the same afternoon.', 'orders, items_api, campaign_ads, campaigns, ads_daily, adtool_campaign_ad_events', 'Worked out when you open the page and held for a couple of minutes after a read, while the all-accounts answer is prepared every hour so the page opens at once', 'Unit tests on each of the three conditions failing on its own, and on all three holding'],
 ['POTENTIAL_CPC_ORDERS', 'How many times a listing has sold', 'The GREATER of two counts that are not counted the same way, with the answer naming which of the two it came from. Our own order book counts ORDERS: one row is one order, counting every order eBay has not cancelled or lost and that was not refunded, however many units it carried. eBay’s own sold count counts UNITS, so an order of three reads as three there and as one here. The greater is taken because neither alone is the truth: eBay’s count resets when the quantity is revised, and our order records do not reach back to the oldest listings.', 'orders, items_api', 'Worked out with the list', 'Unit tests on each count being the higher one, and on the two agreeing'],
 ['POTENTIAL_CPC_LAST_RUN', 'The last day pay-per-click ran on a listing', 'The most recent day eBay charged a click fee on the listing, as far back as the click-fee record goes, together with any day an ad on it was put back to running inside a pay-per-click campaign. The click-fee record is a rolling one and is usually far shorter than the window asked of it, so where there is no day the page says there is no click fee on record and names the oldest day the record reaches, which is an honest answer: it never claims the listing has never been advertised, because the record cannot know that.', 'ads_daily, adtool_campaign_ad_events, campaigns', 'Worked out with the list', 'The day read back against the listing’s own page, and the oldest day on record read back against the table'],
 ['PEAK_HOURS_FORMAT', 'The hours beside a peak listing', 'London hours written as two numbers with a dash, more than one stretch separated by commas. The second number is the moment the ad stops, not the last hour it runs, so seventeen to twenty three runs from five in the afternoon until eleven at night. A stretch may cross midnight. Stretches that overlap or touch are joined into one, because an hour in two stretches would otherwise be switched twice. Anything that cannot be read is refused when it is typed, with the reason, rather than stored and silently ignored.', 'adtool_peak_items', 'As soon as somebody adds or changes one', 'Unit tests on good hours, hours across midnight, overlapping hours and text that is not hours at all'],
 ['PEAK_CAMPAIGN', 'Which campaign a peak listing runs in', 'A listing on the by-hand peak list may name one campaign, and then its hours switch the ad in that campaign alone: its ads in every other campaign are left as they are. A row naming none keeps what this list has always done and switches every pay-per-click campaign the listing is in. The campaigns offered are the running pay-per-click campaigns the listing has an ad in, read by the one membership rule every advertising page shares, so the picker cannot offer one the save would turn down. A named campaign with no ad left for the listing switches nothing, and is written down once a day as held back rather than switching the others in its place.', 'adtool_peak_items, campaign_ads, campaigns, items_api, adtool_apply_log', 'As soon as somebody chooses one, and every quarter hour for the switching', 'Unit tests on one campaign named, none named, and a named campaign with no ad left on the listing, and on the save turning down a campaign the listing has no pay-per-click ad in'],
 ['PEAK_SWITCH', 'The system switching a peak listing on and off', 'Every quarter hour, each listing on the by-hand peak list that is set to switch itself and has a pay-per-click ad is compared with its own hours: inside them the ad should be running, outside them it should be paused. Only a change is ever sent, so one boundary costs one instruction, and a quarter hour that never fired is put right on the next one. Sent only for an account whose own live switch is on, at most twenty times a day for an account, and written down either way with what was sent, what came back, and how to undo it. For every other account the row says what it would have sent and nothing leaves the portal.', 'adtool_peak_items, campaign_ads, campaigns, items_api, portal_config, adtool_apply_log', 'Every quarter hour', 'Unit tests on the hour either side of both boundaries, and on nothing being sent for an account whose switch is off'],
 ['TODAY_HOURS', 'Orders received in each hour today', 'Orders and units for every hour of today so far, on a London clock, counted from the order records the five minute sync writes and not from the hourly mirror. It is the same read the day’s four parts are counted from, so the two always agree, and it sits beside the money spent in each hour on one chart. Cancelled orders are left out. An hour nothing arrived in is left out and the chart fills the gap.', 'orders', 'Every time the page is opened, within a minute of the last order sync', 'The hours add up to the same day the four parts of the day add up to'],
 ['DECISIONS_TODAY', 'Decisions on today’s list', 'How many calls today’s run made that are something other than leave it alone. It is a count of exactly the rows the Decision page lists, by the same rule and over every account whichever account the reader is looking at, so the tile and that page can never disagree. It counts the whole list and not a backlog: a decision somebody has already acted on is still one of today’s calls and is still counted, because the Decision page still shows it. Until 28 Oct this figure was written as nought wherever it was printed, which read as nothing to look at.', 'adtool_decisions', 'Every time the page is opened', 'Counted against the rows the Decision page shows, for the same day'],
 ['PEAK_COHORT_LISTINGS', 'The listings on peak time', 'How many listings are on the by-hand peak list right now, and whose they are. A listing counts from the day somebody put it on the list and stops counting on the day it was taken off, and the days in between stay on the record, so the figures under this heading are always about the listings that were actually on peak time on the day being shown. The count beside it says how many of those are set to switch themselves and have hours the system can read, because a row left to a person switches nothing.', 'adtool_peak_items', 'Read live every time the section is opened', 'Counted against the rows the Management list on this same page shows'],
 ['PEAK_HOURS_ON_OFF', 'Hours on and off peak today', 'For every listing set to switch itself whose hours can be read, the part of today already gone is counted against its own hours and the part still to come is counted the same way, and the four figures are listing-hours: one listing for one hour is one. The hour the clock is in is split at the minute, so nothing is claimed for a minute that has not happened yet. A listing left to a person and a listing whose hours cannot be read are both left out and counted apart, because neither of them is being switched.', 'adtool_peak_items', 'Read against the London clock every time the section is opened', 'The hours on and the hours off add back up to the whole of today across the listings counted'],
 ['PEAK_SPEND_AVOIDED', 'Money no longer spent outside the peak hours', 'What a listing spends in a day in the hours outside its own stretches now, against what it spent in a day in those same hours over the twenty eight days before it joined. eBay publishes no ad spend by hour, so the hourly figures are our own readings of its running total every few minutes, each difference booked to the hour it arrived in; a day’s first reading belongs to no hour of trading and is left out. Before and after are compared only over the listings we hold readings for on both sides, each counted as its own money per day. With nothing from before, the answer is blank and says so.', 'adtool_peak_items, adtool_listing_hour, adtool_ads_intraday', 'Worked out when the section is opened, from the hourly roll-up', 'Unit tests on the per-day arithmetic, on a listing with no before-data being left out of the comparison, and the hours read back against the listing’s own page'],
 ['PEAK_SALES_IN_OUT', 'Orders inside and outside the peak hours', 'Every order for a listing on the list is placed in the London hour it arrived in and judged against that listing’s own hours: inside them or outside them, for today, the last seven days and the last twenty eight. An order only counts for a day the listing was actually on the list. eBay does not say which hour a click or a sale it credits to an ad happened in, so this is the hour the ORDER arrived and not the hour of the click, and the page says so. A listing whose hours cannot be read is left out rather than having all of its orders read as landing outside hours it never had.', 'adtool_peak_items, orders', 'Worked out when the section is opened, within a minute of the last order sync', 'Unit tests on an order either side of both boundaries and on a listing’s day before it joined the list not counting'],
 /* the 31 Oct brief, §3: the 24-hour pattern engine and the dead-hour switch-off */
 ['PEAK_PROFILE', 'A listing’s own 24-hour span', 'What each hour of the day did for one listing over the lookback: the money spent in it, the clicks, the orders, the units and the takings, with how many days we hold a reading for that hour, on how many it spent, and on how many it sold. Read from the hourly roll-up alone, so the portal has one hourly figure and not two. Today is kept out of the pattern, because a part day reads as quiet in every hour the clock has not reached. Days are weighted as the owner asked: the same weekday’s last four occurrences count double, and so do the last seven.', 'adtool_listing_hour, adtool_ads_intraday, orders', 'Every night at the planning tick, and again at a cut between two parts of the day for a listing the drift check flagged', 'Unit tests on the weighting, on today being out of the pattern, and on a day counted twice by both reasons'],
 ['PEAK_DEAD_HOURS', 'The hours a listing never sells in', 'An hour is dead when money went out in it on a day we have a reading for and no order came back on any of them: one sale, in one hour, on one day keeps the hour. An hour that never spent and drew too few clicks is not dead. The part of the day a listing’s sales come from is never switched off, and nothing is that part until the listing has sold enough for a share to mean anything. Touching dead hours join into one stretch, counted round midnight. A stretch too short to switch for is left running, and so is the cheapest dead hour beside one that would leave the ad on for less.', 'adtool_listing_hour, adtool_listing_slot, adtool_peak_items, portal_config', 'With the profile', 'Unit tests on a dead window inside the hours, on a stretch too short being dropped, on a quiet hour inside a proven slot never being dead, on the running gap being swallowed only when it was dead itself, on the owner’s own worked example of an hour being given back at each end of a stretch, on the cheaper of the two hours beside a gap being the one given back, and on two orders in a window proving no part of a day'],
 ['PEAK_SCHEDULE', 'The day a listing will actually run', 'Twenty four states, one for each UK hour, each with a short line saying why it reads that way. The hours somebody typed are the envelope and this can only narrow them: outside them the ad is off as before, inside them it is on unless a dead stretch takes it off, and nothing here can put an ad into an hour nobody asked for. A dead stretch is applied only once there are enough days behind the pattern and the listing is still playing on it; short of either, the day runs on the typed hours and the dead stretches come back as a suggestion. A day with no row runs on its typed hours.', 'adtool_peak_schedule, adtool_peak_items, adtool_listing_hour, adtool_regimes, portal_config', 'Every night at the planning tick, and at 06:00, noon and 17:00 for a listing the drift check flagged', 'Unit tests on the envelope never widening, on too few days giving a suggestion rather than a schedule, and on a hold overruling both'],
 ['PEAK_HOLD', 'Holding a listing on or off by hand', 'A listing on the peak list can be held on for the whole day or off for the whole day, and a hold overrules both its typed hours and its pattern, with a reason printed against every hour. Only Management, an Ops Head or an Advertising Manager may set one, and who set it and when is written to the audit trail. Every row is born on the schedule, which is what the list did before holds existed. A hold decides a wanted state and nothing more: it reaches eBay only through the quarter-hourly switch, for an account whose live switch is on, under the same ceiling and refusal rule as every other change.', 'adtool_peak_items, audit, adtool_apply_log', 'As soon as somebody sets one, and every quarter hour for the switching', 'Unit tests on a hold on and a hold off beating the schedule, and the audit row read back against the actor'],
 ['PEAK_TRACKING', 'Whether a listing is still playing on its pattern', 'The owner’s own condition for keeping a listing on its 24-hour pattern, answered by the drift rule the portal already has rather than a second one beside it: today’s hours are compared with the pattern’s by the same measure, against the same threshold, with the same floor of orders either side below which that rule declines to call a drift. Where the pattern check has already written a change of shape for the listing, that record is the answer and the day it was written is named. Too few orders either side is still tracking. A listing no longer tracking falls back to its typed hours, and the schedule says so.', 'adtool_regimes, adtool_listing_hour, adtool_profiles', 'With the schedule', 'Unit tests on a drift record deciding it, on the order floor, and on the two shapes agreeing'],
 ['SPEND_BACK_WINDOWS', 'What a listing spent over the last three, seven and fourteen days', 'The listing’s own ad spend over the last three, seven and fourteen FINISHED days, beside what it has spent today. Every window ends yesterday, because eBay publishes a day’s ad report the day after and a window reaching into today would read every listing as having had a cheap day. The spend already carries the fee charged on clicks, so nothing is added on top of it. A day with no row simply does not count.', 'adtool_listing_day', 'Worked out when you open the page, and held for a minute', 'Unit tests on the three windows never being out of order, and the figures read back against the listing’s own page'],
 /* the 31 Oct brief, §4: the videos on our listings, and what happened to sales after each one */
 ['VIDEO_COHORT', 'Which listings carry a video', 'eBay’s own answer, asked listing by listing: GetItem carries the video IDs on a listing, and a listing with at least one is in. The sweep works through the fleet active listings first and longest-unchecked first, so every live listing is asked about within a day and again every ' + ADTOOL_VIDEO_RECHECK_DAYS + ' days. Beside eBay’s answer sits the portal’s own record, where a lister marks the video stage done, and the two differences are listed rather than reconciled away: a video nobody recorded, and a record with no video. A listing counts from the day we can prove it carried the video, which is its upload day where that decoded and otherwise the first day the sweep saw it.', 'items_api, adtool_listing_video, listing_ladder', 'Every hour, up to ' + ADTOOL_VIDEO_SWEEP_PER_ACCOUNT + ' listings an account, and each live listing again ' + ADTOOL_VIDEO_RECHECK_DAYS + ' days after it was last asked about', 'The sweep’s own count read back against the 102 listings the 18 October study found, and unit tests on the two difference lists'],
 ['VIDEO_ADDED_ON', 'The day a video went on a listing', 'eBay publishes no upload date, so the day comes from its own record of the video, which names that moment twice. First the thumbnail’s picture address: sixteen characters decoding to twelve bytes whose ninth to twelfth are the second the file was stored, verified on 1,246 photos and all 102 thumbnails of the 18 October study. Second the expiry date, eBay’s own upload moment plus a year. Agreeing to within the minute, the day is marked cross-checked; where one answers it is named; where they differ the thumbnail wins and the gap sits beside it. The item page’s uploadDate is the listing’s start time and is never read. Failing that, the lister’s record date, marked as such, otherwise blank.', 'adtool_listing_video, listing_ladder', 'With the sweep, and only for a listing whose day is not known yet', 'The decoded day read back against the 102 dates the 18 October study recovered, the two signals read back against one another on three accounts’ live videos, and unit tests on both decodes and on the rule that picks between them'],
 ['VIDEO_BEFORE_AFTER', 'Sales before and after the video', 'Equal windows each side of the upload day, with that day itself in neither of them because the video went on part way through it. The window is the shorter of three: the days since the video, the history before it, and the ceiling asked for, which is ' + ADTOOL_VIDEO_WINDOWS.join(' days and then ') + ' days once that many exist either side. Units and takings come from the order book, cancelled and lost orders left out, on London dates; the ad spend is the click fee already booked against the listing’s day. Beside each listing sits the rest of its account over the same dates, so a fortnight when the whole account fell is not read as the video’s doing.', 'adtool_listing_day, orders, adtool_listing_video, adtool_listings', 'Worked out when the page is opened, over finished days only', 'The same arithmetic as the 18 October workbook, unit tested against three of its own listings'],
 /* the 31 Oct brief, §5: how old a figure may be before the tile beside it says so, and the
 reading everything about today stands on */
 ['FRESHNESS', 'How old a figure is allowed to be before the tile says so', 'Every tile carrying an “as of” time ages it against two figures a manager sets: the first turns the badge beside it amber, the second turns it red and raises an alert. Both are read off the answer the tile is drawn from, and every answer reads them out of one place, so changing either in Management moves every badge and the alert together. A figure nobody has set falls back to the owner’s own, both are held to a range they mean something in, and amber is never allowed past red, because a tile cannot be both at once. A tile with no reading behind it says so rather than printing a time.', 'portal_config', 'Read with every answer that carries a stamp', 'Unit tests on a key nobody has set, on a mistyped figure, on amber past red, and on a stamp nobody could read'],
 ['SAMPLER_RUNS', 'The reading of today\'s figures, run by run', 'eBay publishes no hourly ad figures, so the portal reads its running total every ' + ADTOOL_SAMPLER_EVERY_MIN + ' minutes while a peak listing is inside its own hours, and more slowly otherwise, at a spacing a manager sets. Every figure about today stands on that reading. The sampler keeps no run record of its own: it writes a row per account and family for each sample that LANDED, and the runs are grouped out of those rows, which is what the badges and the stale alert are judged on. Each run shows when it started, how far its samples spread, how many rows it carried and the gap back to the one before, so a stall reads as one long gap.', 'adtool_intraday_ticks, portal_config', 'Read every time the Data health page is opened', 'Unit tests on samples seconds apart counting as one run, on a missed run showing as a longer gap, on the oldest run shown carrying no gap it cannot know, and the gaps read back against the timer in force'],
 /* the 10 Nov rule: a peak listing that spends its limit without selling is stopped for the day */
 ['PEAK_STOPLOSS', 'Stopping a peak listing that spends without selling', 'A listing on the by-hand peak list that has spent its day limit on ads today and sold nothing is paused for the rest of the UK day. It is judged only inside the hours somebody typed for it, only while nobody is holding it on or off by hand, and once a day at most. The limit, and whether the rule runs at all, are figures a manager sets and the page prints them. The sale is counted from both order records and the greater taken, so a sale seen in either lifts the listing. The pause goes out through the same sender, live switch and daily ceiling as the hours do, and is written down either way.', 'adtool_peak_items, adtool_intraday_latest, adtool_orders, orders, portal_config, adtool_peak_stops, adtool_apply_log', 'After every reading of today\'s figures taken while a listing on the peak list is inside its own hours', 'Unit tests on the limit either side of a penny, on a sale lifting it, on a stop already recorded, on an hour it is outside and on a hold somebody set; and the stop read back against what was sent and against the listing\'s own ad on eBay'],
 ['VIDEO_VS_NO_VIDEO', 'With a video against without one', 'The same aggregate twice over the same dates, once over the listings that carry a video and once over the listings of the same account that do not, per account and per case type. Views and the click-through rate come from eBay’s traffic report, which is per listing over a 7-day and a 30-day window and never per video play; everything else is daily. Each side is divided by its own number of listings, because an account with four videos and four hundred other listings would otherwise read as a collapse. A group with nothing on one side is blank and says so, because a comparison against nought is not a comparison.', 'traffic_listing, adtool_listing_day, adtool_listings, adtool_listing_video', 'Worked out when the page is opened', 'Unit tests on the per-listing division, on a group with one side empty, and the figures read back against the Overview for the same window'],
]
```

- `ADTOOL_LIVE_SPLIT_LIST_CAP` = `500` — ---- Entire Live Listings: every active listing, in one of three places ----
- `ADTOOL_LIVE_SPLIT_UNIVERSE_CAP` = `4000`
- `ADTOOL_POTENTIAL_LIST_CAP` = `200` — ---- Potential CPC: the list that fills itself ----
- `ADTOOL_POTENTIAL_LOOKBACK_DAYS` = `180`
- `ADTOOL_PEAK_SWITCHABLE_SQL` = `"SELECT ca.listing_id AS item_id, ca.account, ca.campaign_id, c.name, c.status AS c_status, c.funding_model, COALESCE(ca.ad_status, '') AS ad_status, ca.synced_at AS ad_synced_at FROM campaign_ads ca JOIN campaigns c ON c.account = ca.account AND c.campaign_id = ca.campaign_id JOIN items_api ia ON ia.item_id = ca.listing_id WHERE c.funding_model = 'COST_PER_CLICK' AND NOT EXISTS (SELECT 1 FROM portal_config pc WHERE pc.key = 'adtool_boost_campaign_' || ca.campaign_id AND pc.value = 'on') AND (c.status LIKE '%RUNNING%' OR c.status = 'ENDING_SOON') AND ia.status = 'ACTIVE' AND COALESCE(ca.ad_status, '') <> 'ARCHIVED'"` — ---- Peak hours: the system switches management's list ---- The switchable ad is NOT the shared ADTOOL_LIVE_AD_SQL membership. That rule treats a PAUSED pay-per-click ad as not live, which is right everywhere else and wrong here: a paused ad is exactly the one this job has to turn back ON when the peak starts. So the rule here is "an ad that can be switched": a pay-per-click ad that is not archived, in a running camp
- `ADTOOL_PEAK_MANUAL_CAP` = `500`
- `ADTOOL_PEAK_PLAN_CAP` = `60` — listings worked out in one run; the rest keep their typed hours
- `ADTOOL_PEAK_PLAN_CHUNK` = `10` — listings per hourly read, so one statement never returns a day's fleet
- `ADTOOL_PEAK_PLAN_MS` = `20000` — the run's own clock, so a long list ends tidily rather than being cut off
- `ADTOOL_MANUAL_PAUSE_WHY` = `'paused by a person (on eBay or at a desk), not by the portal: a management decision stands, nothing turns it on until a person does'`
- `ADTOOL_PPC_RULES` = 
```js
{
 1: { key: 'adtool_ppc_rule_1', name: 'Each new listing: the revision agent builds its keyword campaign (£3 a day, runs all day; no Smart campaign, no Morning peak)' },
 2: { key: 'adtool_ppc_rule_2', name: 'The £2 brake (morning), counted again from the last order' },
 3: { key: 'adtool_ppc_rule_3', name: '£5 up to the first revision, then Waiting for revision' },
 4: { key: 'adtool_ppc_rule_4', name: 'First revision after 72 hours, handed to the revision agent' },
 5: { key: 'adtool_ppc_rule_5', name: 'Second revision after 7 days, SQR campaign built' },
 6: { key: 'adtool_ppc_rule_6', name: 'Out after the last £5' },
 7: { key: 'adtool_ppc_rule_7', name: 'ROAS 5 is left alone' },
 9: { key: 'adtool_ppc_rule_9', name: 'The £3 rule on all-day items (3-day and 7-day ROAS under 3.5)' },
 10: { key: 'adtool_ppc_rule_10', name: 'Back through the morning: three mornings and the morning test' },
 11: { key: 'adtool_ppc_rule_11', name: 'The transition: 48 hours all day on the £2 brake' },
 12: { key: 'adtool_ppc_rule_12', name: 'Evening Peak on the £2 brake, each session counted by itself' },
 13: { key: 'adtool_ppc_rule_13', name: 'Three days running' },
 14: { key: 'adtool_ppc_rule_14', name: 'Out of CPC: paused, into General Dynamic or General at 10%' },
 15: { key: 'adtool_ppc_rule_15', name: 'Gaps and doubles, every hour' },
 16: { key: 'adtool_ppc_rule_16', name: '21:59: every CPC ad stored and paused for the night (owner, 23 Dec: all items)' },
 17: { key: 'adtool_ppc_rule_17', name: '07:01: every ad back exactly as it stood at 21:59' },
 18: { key: 'adtool_ppc_rule_18', name: 'Keyword and Smart max-CPC ladder: 0.25 at ROAS 5, 0.20 at 4, 0.15 at 3, 0.10 under 3, over 7 days' },
 readings: { key: 'adtool_ppc_readings', name: 'Readings every 5 minutes inside peak hours, sparing outside' },
}
```
 — ADTOOL-PPC-PURE-BEGIN
- `ADTOOL_PPC_RULE_ORDER` = `[1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 'readings']`
- `ADTOOL_PPC` = 
```js
{
 brake_gbp: 2, stage_gbp: 5, allday_gbp: 3, allday_roas_floor: 3.5, exempt_roas: 5,
 morning_test_roas: 3, morning_test_small_gbp: 2.5, morning_test_small_roas: 3.5, morning_test_mornings: 3,
 transition_hours: 48, rev1_hours: 72, rev2_days: 7, three_days: 3, night_roas: 4, night_days: 3, roas_days_short: 3, roas_days_long: 7,
 general_bid_pct: 10, price_split_gbp: 15, own_budget_gbp: '3.00', morning_hours: '09-13', evening_hours: '17-22',
 day_start_hour: 6, night_pause_hm: '21:59', night_restore_hm: '07:01', quiet_from_hour: 22, quiet_to_hour: 7,
 readings_peak_min: 5, readings_quiet_min: 15, send_cap_per_account_day: 2000,
 /* Rule 18 (owner, 23 Dec): the bid a keyword or a per-item Smart campaign earns over kw_days, highest band first */
 kw_days: 7, kw_bands: [[5, '0.25'], [4, '0.20'], [3, '0.15'], [0, '0.10']], kw_cps_gbp: 2, kw_min_spend_down_gbp: 1, kw_step_hours: 24,
 kw_cap_run: 400, kw_cpc_cap_run: 60, kw_run_from_hour: 6, kw_run_to_hour: 21, kw_pull_every_hours: 2,
 /* 24 Dec, first live run: eBay refuses a Smart campaign's max CPC under 0.20 (36163: 0.20 taken, 0.15 and 0.10 refused 88 times) */
 kw_smart_floor: '0.20',
 /* the night (owner, 23 Dec: every CPC ad off 22:00 to 07:01): requests a run may spend, the rest owed to the next continuation */
 night_all: true, night_requests_per_run: 300, dawn_requests_per_run: 300, dawn_verify_per_run: 250,
 /* 24 Dec (owner): a new listing's first campaign is built by the revision agent on relevant keywords and runs all day
```
 — the figures, every one of them from the owner's sheet; printed from here, never typed on a page
- `ADTOOL_PPC_STAGES` = `['', 'launch', 'new1', 'wait_rev1', 'new2', 'wait_rev2', 'new3', 'done', 'out', 'morning_test', 'transition', 'allday', 'r13']`
- `ADTOOL_PPC_STATE_COLS` = `['account', 'stage', 'stage_since', 'stage_reason', 'live_day', 'day1_at', 'rev1_due', 'rev2_due', 'stage_started', 'stage_budget', 'exempt_rev1', 'exempt_rev2', 'morning_test_from', 'transition_from', 'own_campaign_id', 'sqr_campaign_id', 'note']`
- `ADTOOL_PPC_MEMBERS_SQL` = `"SELECT ca.listing_id AS item_id, ca.account, ca.campaign_id, c.name, c.status AS c_status, c.funding_model, COALESCE(c.ad_rate_strategy, '') AS strategy, COALESCE(ca.ad_status, '') AS ad_status, COALESCE(ca.ad_group, '') AS ad_group, ca.ad_id, ca.bid_pct, c.bid_pct AS c_bid FROM campaign_ads ca JOIN campaigns c ON c.account = ca.account AND c.campaign_id = ca.campaign_id WHERE (c.status LIKE '%RUNNING%' OR c.status = 'ENDING_SOON') AND NOT EXISTS (SELECT 1 FROM portal_config pc WHERE pc.key = 'adtool_boost_campaign_' || ca.campaign_id AND pc.value = 'on') AND COALESCE(ca.ad_status, '') <> 'ARCHIVED'"` — ---- the ads a listing has, in every running campaign, CPC and pay-per-sale alike -------------------
- `ADTOOL_PPC_PROTECT_KEYS` = `{ d7: 'adtool_ppc_protect_7d', d30: 'adtool_ppc_protect_30d', d60: 'adtool_ppc_protect_60d' }` — ---- THE PROTECTED LIST (owner, 22 Dec 2026: "the top items of the last days and months, across every account — keep your automation off them"). Protected = orders in the last 7 days >= adtool_ppc_protect_7d (5), or in the last 30 days >= adtool_ppc_protect_30d (20), or in the last 60 days >= adtool_ppc_protect_60d (40) — from the order book, refreshed every hour — or named by hand (source 'hand'). A protected listin
- `ADTOOL_PPC_PROTECT_DEFAULTS` = `{ d7: 5, d30: 20, d60: 40 }`
- `ADTOOL_KW_FAMILY` = `'kw7'` — ---- RULE 18 (owner, 23 Dec 2026): THE KEYWORD AND SMART MAX-CPC LADDER, the engine side ---------------------------- Figures from eBay's own keyword report (one task per account over the last kw_days, filed every kw_pull_every_hours between kw_run_from_hour and kw_run_to_hour UK) and from the per-campaign daily table for the per-item Smart campaigns. Sends: one bulk_update_keyword per campaign, one update_bidding_st
- `ADTOOL_PPC_REV_STEPS` = `['picked', 'researched', 'sqr', 'proposed', 'approved', 'revised', 'built', 'keywords', 'negatives', 'campaign', 'skipped', 'note']` — ---- THE REVISION AGENT'S PROGRESS AND THE REVISION BOARD (owner, 23 Dec 2026) --------------------------------- "A Revision updates page: when the item went live, how many sit in the 72-hour revision, how many are coming, how many in the 7-day revision, how many archived; the agent updates the portal as it works so we see the work live." The agent posts each step through adsRevisionProgress; the step lands on the ha
- `ADTOOL_LR_OUTCOMES` = `['pending', 'revised', 'not_revised', 'built']` — built: a launch hand-over, where the campaign is the work and the listing is not revised
- `ADTOOL_LR_WHAT` = `['', 'title+description', 'title', 'description']`
- `ADTOOL_LR_CAMPAIGN` = `['', 'kept', 'sqr_built', 'none']`
- `ADTOOL_LR_STAGES` = `['launch', 'rev1', 'rev2']`
- `ADTOOL_LR` = `{ recent: 200, open: 600, fresh: 300, fresh_open_days: 45, list_rows: 1200, range_days: 62, range_rows: 1500, sales_days: 14, light: 40000 }` — what one page answer carries; every count is made over all rows, so a cap on the rows shown never bends a total
- `ADTOOL_LR_ROW_SQL` = `"SELECT x.list_id, x.part, x.item_id, x.account, x.ask, x.given_at, x.given_day, x.outcome, x.what, x.revised_at, x.revised_day, x.title_before, x.title_after, x.rest_until, x.reason, x.campaign_action, x.campaign_id, x.keywords, x.negatives, x.ads_removed, x.review_due, x.note, COALESCE(i.title, '') AS title, COALESCE(i.image, '') AS image, COALESCE(i.status, '') AS listing_status FROM adtool_lr_items x LEFT JOIN items_api i ON i.item_id = x.item_id"`
- `ADTOOL_LR_REV_SQL` = `"SELECT r.item_id, r.stage, r.account, r.handed_at, r.back_at, r.back_by, r.campaign_id, r.status, r.note, COALESCE(i.title, '') AS title, COALESCE(i.image, '') AS image, COALESCE(i.status, '') AS listing_status, COALESCE(s.stage, '') AS item_stage, COALESCE(s.live_day, '') AS live_day, CASE WHEN pr.item_id IS NULL THEN 0 ELSE 1 END AS protected FROM adtool_ppc_revisions r LEFT JOIN items_api i ON i.item_id = r.item_id LEFT JOIN adtool_ppc_items s ON s.item_id = r.item_id LEFT JOIN adtool_ppc_protect pr ON pr.item_id = r.item_id AND pr.removed_at = ''"`
- `ADTOOL_LR_DETAIL_SQL` = `"SELECT list_id, item_id, ask, outcome, what, revised_at, title_before, title_after, reason, campaign_action, campaign_id, keywords, negatives, note FROM adtool_lr_items WHERE part = 'new'"`
- `ADTOOL_PPC_REPORT_WORDS` = 
```js
{
 'R3 intake': 'New listings taken under the clock (Rule 3)', 'R3 stop': 'Used its £5 without an order (Rule 3)', 'R4 handover': 'Handed to the revision agent, 72 h (Rule 4)', 'R4 stop': 'Paused for the hand-over (Rule 4)', 'R5 handover': 'Handed to the revision agent, 7 days (Rule 5)', 'R5 stop': 'Paused for the second revision (Rule 5)', 'R4 back': 'Back from the revision agent (Rule 4)', 'R5 back': 'Back from the revision agent (Rule 5)', 'R4 fresh5': 'Fresh £5 after the revision', 'R5 fresh5': 'Fresh £5 after the second revision', 'R7 exempt': 'Left alone at ROAS 5+ (Rule 7)', 'R8 done': 'Testing over, a running item (Rule 8)',
 'R2 stop': '£2 brake (Rule 2)', 'R12 stop': 'Evening £2 brake (Rule 12)', 'R9 stop': '£3 rule, all-day stop (Rule 9)', 'R10 move': 'Put on the Morning list (Rule 10)', 'R10 pass': 'Passed the morning test, into the transition (Rule 10)', 'R10 out': 'Failed the morning test, out of CPC (Rule 10)', 'R11 stop': 'Transition brake (Rule 11)', 'R11 move': 'Back to the Morning list (Rule 11)', 'R11 allday': 'Transition complete, all day (Rule 11)', 'R13 stop': 'Three days running (Rule 13)', 'R6 out': 'Out after the last £5 (Rule 6)', 'R6 move': 'Into General Dynamic / General (Rule 14)', 'R10 move_out': 'Into General Dynamic / General (Rule 14)', 'R14 out': 'Out of CPC (Rule 14)',
 'R15 double': 'Double taken out of General/Dynamic (Rule 15)', 'R15 gap': 'Gap filled (Rule 15)', 'R16 night': 'Paused for the night (Rule 16)', 'R17 restore': 'Back in the morning (Rule 17)',
 'R18 bid_up': 'Keyword bid raised (Rule 18)', 'R18 bid_down': 'Keyword bid lowered (Rule 18)', 'R18 cpc_up': 'Smart max CPC raised (Rule 18)', 'R18 cpc_down': 'Smart max CPC lowered (Rule 18)',
 'R1 launch': 'Handed to the revision agent to build its campaign (Rule 1)', 'R1 launched': 'Keyword campaign built by the agent, under the rules all day (Rule 1)',
}
```
 — ---- THE NIGHTLY CHANGES REPORT (owner, 22 Dec: "develop the changes report every night") ------------------- Every action the rules took in a UK day, item by item, with eBay's answer and the listing's CPC spend since the action, composed at 22:11 UK (after the night job) and stored; the Ads command centre shows it and hands out the PDF; Management gets a letter with the summary. By hand through adsPpcDayReport {day,
- `ADTOOL_PPC_REPORT_ORDER` = `['R16 night', 'R17 restore', 'R15 double', 'R15 gap', 'R3 intake', 'R4 handover', 'R4 stop', 'R5 handover', 'R5 stop', 'R4 back', 'R5 back', 'R3 stop', 'R7 exempt', 'R2 stop', 'R12 stop', 'R9 stop', 'R10 move', 'R10 pass', 'R10 out', 'R11 stop', 'R11 move', 'R11 allday', 'R13 stop', 'R6 out', 'R6 move', 'R14 out', 'R8 done', 'R18 bid_up', 'R18 bid_down', 'R18 cpc_up', 'R18 cpc_down', 'R1 launch', 'R1 launched']`
- `TRAFFIC_QUOTA_RESERVE_PCT` = `5` — the share of eBay's limit the sampler never spends
- `TRAFFIC_DOC_LIMIT_PER_DAY` = `100` — eBay's published daily limit for traffic_report, per application
- `TRAFFIC_LISTING_CALLS_PER_DAY` = `2` — per account: the 7-day and the 30-day per-listing reads, once a day
- `TRAFFIC_QUOTA_RESERVE_KEY` = `'adtool_traffic_quota_reserve'`
- `TRAFFIC_BACKOFF_KEY` = `'adtool_traffic_backoff_'` — + account, a UTC instant
- `TRAFFIC_BACKOFF_MIN_KEY` = `'adtool_traffic_backoff_min_'` — + account, the step that set it
- `TRAFFIC_BACKOFF_FIRST_MIN` = `15` — the first rung of the ladder after a refusal
- `TRAFFIC_BACKOFF_MAX_MIN` = `120` — and its ceiling
- `TRAFFIC_TICK_MIN` = `5` — the sampler's own cron slot: see cronMap
- `TRAFFIC_QUOTA_USER_PATH` = `'/developer/analytics/v1_beta/user_rate_limit'` — TWO PATHS, AND THE ORDER MATTERS. The traffic report is a USER-authorised call: each account has its own eBay token, so the quota that actually refuses it is that account's own, and eBay publishes that on user_rate_limit against the account's own token. rate_limit is the APPLICATION's figure and eBay only answers it to an application token, so it is the fallback: a figure shared by every account is still better than 
- `TRAFFIC_QUOTA_PATH` = `'/developer/analytics/v1_beta/rate_limit'`
- `TRAFFIC_QUOTA_API` = `'analytics'`
- `TRAFFIC_QUOTA_RESOURCE` = `'getTrafficReport'`
- `TRAFFIC_HOUR_DAYS_SHOWN` = `30` — 2 Nov 2026 (owner: "where is the breakdown of hours? i need hour to hour bars in this page too"). ONE reader for the whole hour block, because the page and the key-authed probe must never come to disagree about whether an hour holds anything. There are TWO sources behind THREE series: traffic_hour the portal's own five-minute clock — impressions and views. It was created on 2 Nov 2026, so it holds nothing before that
- `BOOKS_REFUND_FROM` = `'2026-08-01'` — ==================================================================================== 17 Dec 2026 (owner) — THE BOOKS' REFUNDS. "eBay refunds are missing from the Sales Analysis sheets, so the profits are wrong." Law: a refund is the exact money eBay took from our funds (orders.refunded = the net Finances amount), it belongs to the day the ORDER was placed (UK day), and a cancelled order is never a refund. A sale canc
- `PR_INF` = `Infinity` — ---------------- Price revision desk (31 Oct, Zaid's brief) — pure helpers ---------------- Every live listing is judged by Sir Hasib's own calculator (view-calculator.js, his v18 file symbol for symbol): banded FVF per eBay category, the 10p/30p/40p per-order fee, 0.35% regulatory, the Promoted-General rate on the sale, 20% VAT on every eBay fee, CPC × 1.2, and the sheet's VAT-to-HMRC convention — so Actual profit =
- `PR_SEE_ROLES` = `['Management', 'Ops Head', 'Pricing']` — per-unit profit on every row: Team Lead stays out (the profit gate)
- `PR_OPEN_ROLES` = `PR_SEE_ROLES.concat(['Team Lead'])` — 10 Nov (owner): the desk is pinned into the Team Lead's portal, so the role may now OPEN it — which listings to revise, what they sell at, how many sold, which supplier costs moved, what was decided. It may NOT see an earning: prEarnings stays the old list, and stripEarnings takes the actual profit, the gap, the target, the required price and the whole calculator chain out of the answer. Deciding is unchanged — price
- `SD_OPEN_ROLES` = `PR_OPEN_ROLES.concat(['Order Processor'])` — 3 Dec (owner): "add this sheet to all order processing team portal pages" — the Supplier sourcing page opens to the Order Processors too (they already see item costs and save the supplier links). Like the Team Lead they read it without earnings; the Price revision desk itself stays closed.
- `PR_BANDS` = 
```js
[
 { name: 'Home › Power Strips & Surge Protectors', tiers: [[250, 9.9], [PR_INF, 7.9]], red: true, l1: /^home/, sub: /power strip|surge|extension lead/ },
 { name: 'Home › Appliances / DIY Tools & Workshop', tiers: [[400, 6.9], [PR_INF, 3]], red: true, l1: /^home/, sub: /applianc|diy tool|power tool|hand tool|workshop/ },
 { name: 'Home › Furniture / Bath / Plumbing', tiers: [[500, 10.9], [1000, 7.9], [PR_INF, 3]], red: true, l1: /^home/, sub: /^furniture|^bath( |$)|plumbing/ },
 { name: 'Home, Furniture & DIY (lighting, etc.)', tiers: [[500, 11.9], [PR_INF, 7.9]], red: true, l1: /^home/, sub: null },
 { name: 'Vehicle › Tyres / GPS Sat Nav / Power Tools', tiers: [[750, 6.9], [PR_INF, 3]], red: false, l1: /^vehicle/, sub: /tyre|tire|sat nav|gps/ },
 { name: 'Vehicle Parts & Accessories (auto electrical)', tiers: [[750, 9.5], [PR_INF, 3]], red: false, l1: /^vehicle|^car/, sub: null },
 { name: 'Computers › Laptops/Desktops/Tablets/Drives/Printers', tiers: [[1000, 6.9], [PR_INF, 3]], red: false, l1: /^computer/, sub: /^(laptops & netbooks|desktops & all-in-one|tablets & ebook|drives, storage|printers, scanners)/ },
 { name: 'Computers, Tablets & Networking (mouse, keyboard, USB)', tiers: [[PR_INF, 9.9]], red: false, l1: /^computer/, sub: null },
 { name: 'Health › Hair Extensions & Wigs', tiers: [[PR_INF, 11.9]], red: false, l1: /^health/, sub: /hair extension|wig/ },
 { name: 'Health › Electronic Smoking', tiers: [[PR_INF, 12.9]], red: false, l1: /^health/, sub: /smoking|vap(e|ing)/ },
 { name: 'Health & Beauty (personal care)', tiers: [[PR_INF, 10.9]], red: false, l1: /^health/, sub: null },
 { name: 'Garden & Patio', tiers: [[PR_INF, 10.9]], red: false, l1: /^garden/, sub: null },
 { name: 'Mobile › Mobile & Smart Phones', tiers: [[1000, 6.9], [PR_INF, 3]], red: false, l1: /^mobile/, sub: /^mobile & smart phones|^smart ?phones/ },
 { name: 'Mobile Phones & Communication', tiers: [[PR_INF, 9.9]], red: false, l1: /^mobile/, sub: null },
 { name: 'Clothes › Women\'s Bags & Handbags', tiers: [[800, 12.9], [PR_INF, 7]], red: false, l1: /^clothes/, sub: /handbag|bags & handbags|women's bags/ },
 { name: 'Clothes, Shoes & Accessories', tiers: [[PR_INF, 11.9]], red: false, l1: /^clothes/, sub: null },
 { name: 'Jewellery › Watches, Parts & Accessories', tiers: [[750, 12.9], [PR_INF, 3]], red: false, l1: /^jewel/, sub: /^watches/ },
 { name: 'Jewellery & Watches', tiers: [[1000, 14.9], [PR_INF, 4]], red: false, l1: /^jewel/, sub: null },
 { name: 'Pet Supplies', tiers: [[PR_INF, 12.9]], red: false, l1: /^pet/, sub: null },
 { name: 'Sporting Goods', tiers: [[PR_INF, 10.9]], red: false, l1: /^sporting/, sub: null },
 { name: 'Toys › Tents', tiers: [[250, 10.9], [PR_INF, 7.9]], red: false, l1: /^toys/, sub: /tent/ },
 { name: 'Toys & Games', tiers: [[PR_INF, 10.9]], red: false, l1: /^toys/, sub: null },
 { name: 'Video Games › Consoles', tiers: [[400, 6.9], [PR_INF, 2]], red: false, l1: /^video games/, sub: /^(video game )?consoles/ },
 { name: 'Video Games & Consoles', tiers: [[PR_INF, 9.9]], red: false, l1: /^video games/, sub: null },
 { name: 'Baby', tiers: [[PR_INF, 10.9]], red: false, l1: /^baby/, sub: null },
 { name: 'Sound › TVs/Headphones/HiFi/Home Cinema', tiers: [[1000, 6.9], [PR_INF, 3]], red: false, l1: /^sound/, sub: /^tvs?( >|$)|^home audio|^home cinema|^hi-?fi|> headphones( >|$)|^headphones( >|$)/ },
 { name: 'Sound & Vision', tiers: [[PR_INF, 9.9]], red: false, l1: /^sound/, sub: null },
 { name: 'Cameras › Camcorders/Digital/Film/Lenses', tiers: [[1000, 6.9], [PR_INF, 3]], red: false, l1: /^camera/, sub: /^camcorders|^digital cameras|^film photography|^lenses/ },
 { name: 'Cameras & Photography', tiers: [[PR_INF, 9.9]], red: false, l1: /^camera/, sub: null },
 { name: 'Business, Office & Industrial', tiers: [[PR_INF, 12.5]], red: false, l1: /^business/, sub: null },
 { name: 'Crafts', tiers: [[PR_INF, 12.9]], red: false, l1: /^craft/, sub: null },
 { name: 'Collectables', tiers: [[PR_INF, 10.9]], red: false, l1: /^collectable/, sub: null },
 { name: 'Books, Comics & Magazines', tiers: [[PR_INF, 9.9]], red: false, l1: /^books/, sub: null },
 { name: 'Musical Instruments & DJ Equipment', tiers: [[PR_INF, 10.9]], red: false, l1: /^musical/, sub: null },
 { name: 'Music', tiers: [[PR_INF, 9.9]], red: false, l1: /^music$/, sub: null },
 { name: 'Films & TV', tiers: [[PR_INF, 9.9]], red: false, l1: /films|^dvds/, sub: null },
 { name: 'Wholesale & Job Lots', tiers: [[PR_INF, 12.9]], red: false, l1: /^wholesale/, sub: null },
 { name: 'Antiques', tiers: [[PR_INF, 10.9]], red: false, l1: /^antiques/, sub: null },
 { name: 'Art', tiers: [[PR_INF, 10.9]], red: false, l1: /^art$/, sub: null },
 { name: 'Coins', tiers: [[450, 10.9], [PR_INF, 3]], red: false, l1: /^coins/, sub: null },
 { name: 'Dolls & Bears', tiers: [[PR_INF, 10.9]], red: false, l1: /^dolls/, sub: null },
 { name: 'Event Tickets', tiers: [[PR_INF, 12.9]], red: false, l1: /^events? tickets/, sub: null },
 { name: 'Holidays & Travel', tiers: [[650, 7.9], [PR_INF, 3]], red: false, l1: /^holidays/, sub: null },
 { name: 'Pottery, Ceramics & Glass', tiers: [[PR_INF, 10.9]], red: false, l1: /^pottery/, sub: null },
 { name: 'Sports Memorabilia', tiers: [[PR_INF, 10.9]], red: false, l1: /^sports memorabilia/, sub: null },
 { name: 'Stamps', tiers: [[PR_INF, 10.9]], red: false, l1: /^stamps/, sub: null },
]
```
 — The calculator's category bands. l1 is tested on the FIRST segment of eBay's "A > B > C" path, sub (when present) on the rest — sub-bands sit above their parent so they win.
- `PR_BAND_OTHER` = `{ name: 'Everything Else', tiers: [[PR_INF, 12.9]], red: false }`
- `SUPPLIER_DESK_EXCLUDED_ACCOUNTS` = `['Yaseen Bhai', 'Rabia Masood']` — 28 Nov (owner): the accounts the Supplier sourcing board leaves out "for now, till instruction to include them back". Empty this list to bring them back.
- `PR_TIER_RANK` = `{ '': 0, low: 1, moderate: 2, serious: 3, red: 4, critical: 5 }`
- `PR_TIER_LABEL` = `{ '': 'Under 10p', low: 'Low risk', moderate: 'Moderate risk', serious: 'Serious risk', red: 'Red alert', critical: 'Critical alert' }`
- `PR_VAR_AD_DEFAULT` = `2` — 1 Dec (owner, on the By-variation box): "I need the item price calculated with £2 default advertising cost — this box is showing data without advertising cost calculation." Every item on the fleet is advertised sooner or later, so a per-variation price judged on no ads at all reads better than the listing will ever trade. This is the advertising cost a unit the By-variation reading carries by default.
- `ALI_LINK_MAX` = `2048` — AliExpress product URLs carry a long signed query string. The old 400-character cap cut 1,199 of the 1,281 stored links (93.6%) mid-query, 91 of them mid-percent-escape. They still open, because the /item/<id>.html path survives ahead of the '?' — but a truncated URL cannot be compared, deduped or re-validated, and a short-form AliExpress link carrying its product id only in the query would be destroyed outright. D1 
- `CPC_MIN_PROFIT` = `3.30` — THE CPC RULE (Hasib, 19 Aug): an item whose raw profit after VAT is under £3.30 has no business in a CPC campaign. The moment the portal sees one, Zain and Management hear about it — that is a money leak running on every sale, so it rings within the 5-minute tick, not tomorrow. One bell per item per day; it clears itself when the item leaves CPC or earns.
- `TRACKING_PUSH_ROLES` = `['Order Processor', 'Management', 'Ops Head', 'Team Lead']` — Who may hand a tracking number to eBay. The processors who type them, and the people who answer for the accounts.
- `ORDER_DATA_ROLES` = `['Order Processor', 'Management', 'Ops Head', 'Team Lead', 'CS']` — Who may read per-order data (buyer, value, deadline): the order-handling chain and CS — mirrors ordersView_'s PII rule on the sheet side and the Orders/Dispatch screens' role lists.
- `ORDER_PII_ROLES` = `['Management', 'Ops Head', 'CS', 'Order Processor']` — Who may see the buyer USERNAME (PII) — mirrors ordersView_: management, Ops Head, CS, Order Processor. A Team Lead reads orders but never the buyer's name.
- `TF_HOLD` = `['DUPLICATE', 'AMBIGUOUS', 'HAS_OTHER', 'FAIL']` — statuses a person decides
- `TF_RETRY_DAYS` = `21` — a NO_MATCH row keeps retrying this long (aliSweep may still fill the number)
- `TF_PULL_DAYS` = `30` — orders older than this are never pulled
- `TF_RECHECK_HOURS` = `12` — an order AliExpress has not shipped yet is re-asked no sooner than this
- `TF_CAPTURED` = `['NEW', 'MATCHED', 'SHADOW', 'PUSHED', 'ALREADY', 'HAS_OTHER', 'DUPLICATE', 'AMBIGUOUS']` — statuses the pull list treats as "already captured" — no second visit while one of these stands
- `ST_MAX_ROWS` = `20` — one hand-in; Apps Script's UrlFetch allows ~60 s and a fresh push is 1–3 s each
- `CS_NAT_NAMES` = 
```js
{ WIMO: 'Where is my order', POD: 'Says delivered, not received', FAULT: 'Faulty / dead', DAMAGE: 'Damaged in transit',
 WRONG: 'Wrong item / variant / missing', NAD: 'Not as described / quality', RETURN: 'Return / refund', CANCEL: 'Cancel / address',
 PRESALE: 'Pre-sale question', POSTSALE_Q: 'How to use', INVOICE: 'Invoice / VAT', FEEDBACK: 'Feedback revision', ACK: 'Courtesy / closure', OTHER: 'Other / unclear' }
```
 — 8 Dec 2026 (owner): the kinds of enquiry, by name (the responder's list), for a category the owner moves a case to
- `CS_AUTO_CLOSER_TEXT` = `"You're very welcome. If you need anything in future, just reply here and I will help straight away."`
- `HELD_CUTOFF_WHY` = `'the Engine was cut off while sending this one, so it is not known whether eBay took it — look at the buyer’s messages in Seller Hub first and send it from there only if it is not there'`
- `CS_SHADOW_READ_ROLES` = `['Team Lead', 'CS', 'Customer Service']` — 7 Dec (owner): the Customer Service team (roles CS / Customer Service) and the Team Lead have the shadow in full — board, cases, study, lookup, decide, send, policies ("no element withheld"). Only the sending-key setup (csShadowKeySet) stays Management's.
- `CS_OWNER_ROLES` = `['Management', 'Team Lead']` — 14 Dec 2026 (owner): "Husnain has no access — give him exactly the access you gave me on the page". The owner's own CS-page powers (the "Ask eBay to step in" box, the 11:30 PM approved-refunds box, the case card's Replacement / Refund boxes, the cancellation and return actions) open to the Team Lead as well. Every press is still recorded in the audit under the presser's own email. The LIVE switches (csAutoSwitch) sta
- `TRUTH_REGISTRY` = 
```js
{
 LATE_NOW: { label: 'Late right now', unit: 'count+£', source: 'orders', module: 'orders', tier: 1, method: 'API_RECOMPUTE' },
 DUE_3D: { label: 'Due within 3 days', unit: 'count', source: 'orders', module: 'orders', tier: 1, method: 'API_RECOMPUTE' },
 AWAITING_ONLY: { label: 'Awaiting', unit: 'count', source: 'orders', module: 'orders', tier: 1, method: 'API_RECOMPUTE' },
 AWAITING_DISPATCH: { label: 'Open orders', unit: 'count', source: 'orders', module: 'orders', tier: 1, method: 'INVARIANT' },
 REFUNDED_NEVER_SENT: { label: 'Refunded — never sent', unit: 'count+£', source: 'orders', module: 'orders', tier: 1, method: 'API_RECOMPUTE' },
 SHIPPED_7D: { label: 'Shipped · 7 days', unit: 'count', source: 'orders', module: 'orders', tier: 1, method: 'D1_RECOMPUTE' },
 CANCELLED_30D: { label: 'Cancelled · 30 days', unit: 'count', source: 'orders', module: 'orders', tier: 1, method: 'D1_RECOMPUTE' },
 PENDING_PAYMENT: { label: 'Pending payment', unit: 'count', source: 'orders', module: 'orders', tier: 1, method: 'D1_RECOMPUTE' },
 ORDERS_TODAY: { label: 'Orders today', unit: 'count+£', source: 'orders', module: 'orders', tier: 1, method: 'D1_RECOMPUTE' },
 ACTUAL_PROFIT: { label: 'Actual profit', unit: '£', source: 'sheet:Raw Profit', module: 'money', tier: 1, method: 'SHEET_RECOMPUTE' },
 VAT_TO_HMRC: { label: 'VAT to HMRC', unit: '£', source: 'sheet:VAT to HMRC', module: 'money', tier: 1, method: 'SHEET_RECOMPUTE' },
 TRUE_EARNING: { label: 'True order earning', unit: '£', source: 'sheet:True Order Earning', module: 'money', tier: 1, method: 'SHEET_RECOMPUTE' },
 SOLD_SHEET: { label: 'Sold (books)', unit: '£', source: 'sheet:Total Sales/Sold For', module: 'money', tier: 1, method: 'SHEET_RECOMPUTE' },
 ALI_COST: { label: 'AliExpress cost', unit: '£', source: 'sheet:Total AliExpress Cost incl VAT', module: 'money', tier: 1, method: 'SHEET_RECOMPUTE' },
 MARGIN: { label: 'Margin', unit: '%', source: 'ratio', module: 'money', tier: 1, method: 'INVARIANT' },
 ROWS_COVERAGE: { label: 'Rows written', unit: 'count/count', source: 'sheet+orders', module: 'money', tier: 1, method: 'INVARIANT' },
 SOLD_API: { label: 'Sold (eBay)', unit: '£', source: 'orders', module: 'money', tier: 1, method: 'D1_RECOMPUTE' },
 RETURNS_API: { label: 'Returns', unit: '£', source: 'orders.refunded', module: 'money', tier: 1, method: 'D1_RECOMPUTE' },
 FUNDS: { label: 'Your funds', unit: '£', source: 'finances', module: 'money', tier: 1, method: 'API_RECOMPUTE' },
 WAITING_ON_ME: { label: 'Waiting on you', unit: 'count', source: 'tasks', module: 'tasks', tier: 1, method: 'D1_RECOMPUTE' },
 DEPT_OPEN: { label: 'Open (dept)', unit: 'count', source: 'tasks', module: 'tasks', tier: 1, method: 'D1_RECOMPUTE' },
 DEPT_OVERDUE: { label: 'Overdue (dept)', unit: 'count', source: 'tasks', module: 'tasks', tier: 1, method: 'D1_RECOMPUTE' },
}
```
 — ---- Path A: the Metric Engine ----
- `TASK_NORM` = 
```js
{
 'Pending': 'OPEN', 'Working': 'IN_PROGRESS', 'Updated': 'IN_PROGRESS',
 'Submitted — awaiting approval': 'SUBMITTED', 'Completed': 'DONE',
}
```

- `SR_NEAR_MIN` = `0.80, SR_NEAR_EDGE = 0.15, SR_TOKENS_MIN = 5` — The near-match rule, for a title eBay has been edited since the book row was typed (a model inserted: "iPhone 17 16 15" → "iPhone 18 17 16 15"). It has to be strict, because this catalogue is full of listings whose titles differ by one word, and a wrong link on a money page is worse than none: the candidate must share 80% of its words AND be a clear winner over the runner-up. Two near-identical case listings therefor
- `HS_REQUIRED` = `['Title', 'Main Keyword Terapeak link', 'Product Link 1 Main supplier', 'Source Price', 'E-Bey Caluclator + £4']` — ————— D1-primary hunt-submit SHADOW (4 Sept, owner spec): re-run the exact validation and dup-check the flip will use, against each real submission, and record would-decide vs actual. Fires nothing, writes only hunt_shadow, changes nothing user-facing. The eval logic here is the front half of the future huntSubmitEngine — proving it before we ever act on it.
- `HS_CALC_PRICE` = `'E-Bey Caluclator + £4'`
- `HS_SOURCE_PRICE` = `'Source Price'`
- `HS_DUP_COLS` = `['Product Link 1 Main supplier', 'Product Link 2', 'Product Link 3']`
- `REP_COUNT_FIELDS` = 
```js
{
 'Item Lister': ['listings done', 'revisions done'],
 'Listing Manager': ['listings done', 'revisions done'],
 'CS': ['buyer replies', 'cases handled'],
 'Order Processor': ['orders processed', 'tracking added', 'orders rechecked', 'wrong orders found'],
 'Product Hunter': ['products added'],
 'Advertising Manager': ['campaigns updated', 'items reviewed'],
 'Management': [], 'Ops Head': [], 'Team Lead': [], 'Pricing': [],
}
```
 — ————— §5 reporting helpers (Reports.gs replicas — timing math only; checkpoint DERIVATION stays on Apps Script, which pushes each user's list with the hourly users sync) —————
- `REP_DAYS` = `['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']`
- `LST_LIMITED_MAP` = 
```js
[
 { to: 'Listing Update', from: ['Listing Update', 'Listing Status'], def: 'Pending ' },
 { to: 'Selected Date', from: ['Selected Date', 'Date Added'], def: '' },
 { to: 'Seasonal', from: ['Seasonal'], def: '' },
 { to: 'Main Keyword Terapeak link ', from: ['Main Keyword Terapeak link'], def: '' },
 { to: 'Image Link of avg sold price ', from: ['Image Link of avg sold price'], def: '' },
 { to: 'Image Link of Zik analytics', from: ['Image Link of Zik analytics'], def: '' }, /* Zik stays while the old Product hunting page is in use; Product hunting 2 sends none */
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
]
```
 — ————— listing-department helpers (Listing.gs §8 replicas) —————
- `LST_FORBIDDEN` = 
```js
['our profit', 'roi', 'profit', 'order earning', 'sell through', 'competitors',
 'top three sales', 'raw profit', 'actual profit', 'margin', 'earning']
```

- `DESK_DEPT_OF_TYPE` = 
```js
{ listing_new: 'Listing', listing_revision: 'Listing', campaign_set: 'Advertising',
 cpc_research: 'Advertising', potential_cpc_review: 'Advertising', loss_review: 'Advertising', supplier_add: 'Orders',
 sourcing_link: 'Hunting', hunt_revision: 'Hunting', end_listing: 'Listing', query: 'CS', general: 'General' }
```
 — WO-02 Path A: departments board from the D1 task mirror — ONE function feeds the merged desk and deptPendingEngine, so a tile and its list cannot disagree (TILE_EQUALS_LIST by shape).
- `DESK_OPEN_STATUSES` = `['Pending', 'Working', 'Updated', 'Submitted — awaiting approval']`
- `LC_ALL_ROLES` = `['Management', 'Ops Head', 'Listing Manager', 'Team Lead']` — ---- listing corrections: the roles that see everyone's, the open statuses, the flag and the returned-line readers (the same shapes view-tasks.js reads), and the one judgement ----
- `LC_OPEN` = `['Pending', 'Working', 'Updated']`
- `HI_ROLES` = `['Product Hunter', 'Team Lead', 'Ops Head', 'Management']` — ======================= M98M HUNTING INTELLIGENCE (hi*) — 19 Dec 2026 ======================= The hunters' 38-point list, built into the portal (owner, 19 Dec 2026: "build it in the portal, robust, second to none; AliExpress API applied for — build the AliExpress side as far as it goes without the API and show me what waits for it"). eBay side (everything available): the Browse API on the engine's application token. 
- `HI_MGMT_ROLES` = `['Management', 'Ops Head', 'Team Lead']`
- `HI_DAILY_CALLS` = `3200`
- `HI_SCAN_KW_PER_TICK` = `20` — 20 Dec (owner: "build all 10"): the 729-keyword backlog clears in ~36 h; ~2,100 calls/day with track
- `HI_TRACK_PER_TICK` = `44` — 24 Dec 2026: 28 → 44 — only 3% of the tracked UK listings had a sold count; the reads now go to likely drop-ship sellers first
- `HI_SELLER_BIG` = `50000` — a seller with this many feedback or more is a big stock-holding store, not a drop shipper (Criteria: seller_score_max)
- `HI_WIN_15` = `30, HI_WIN_30 = 60` — the owner's sales bar (24 Dec): 30+ sold in 15 days or 60+ in 30 days
- `HI_MINE_SELLERS_PER_TICK` = `2` — drop-ship sellers whose whole store is read each hour (one eBay call each)
- `HI_KW_MINE_PER_NIGHT` = `25` — keywords the nightly miner may add from the titles of selling listings
- `HI_RESEARCH_READS` = `20` — instant research: sold counts read at once for a keyword's top 20
- `HI_IP_WORDS` = `/\b(disney|pixar|nike|adidas|puma|iphone|airpods|samsung|lego|marvel|avengers|spider-?man|batman|dc comics|pok[eé]mon|pikachu|eevee|barbie|dyson|stanley|yeti|bosch|makita|dewalt|philips|sony|xiaomi|huawei|gucci|chanel|louis vuitton|hello kitty|sanrio|kuromi|harry potter|hogwarts|star wars|nintendo|super mario|zelda|playstation|xbox|minecraft|fortnite|roblox|paw patrol|peppa pig|bluey|naruto|dragon ball|squishmallow|minnie mouse|mickey mouse)\b/i` — brands, characters and "for <BRAND>" spares: VeRO / IP risk — flagged and the score capped at 40
- `HI_FOR_BRAND` = `/\b(?:[Ff]or|[Ff]its|[Cc]ompatible [Ww]ith)\s+(?!(?:USB|LED|LEDS|UK|EU|US|USA|DIY|PC|TV|RGB|AAA|CAR|CARS|KIDS|MEN|WOMEN|BABY|HOME|GIFT|GIFTS|PET|PETS|DOG|DOGS|CAT|CATS|ALL|THE|AND|NEW|XL|XXL|LCD|HDMI|GPS|SUV|BBQ|MP3|DC|AC|UV|IPX\d*|ADULTS?|BOYS?|GIRLS?|TOOL|TOOLS|BIKE|OFFICE|KITCHEN|GARDEN|OUTDOOR|INDOOR)\b)[A-Z][A-Z0-9&\-]{2,}\b/`
- `HI_SCAN_KEEP` = `60` — candidates kept from a keyword's main search
- `HI_SIGHT_KEEP` = `40` — ranks kept per keyword per day
- `HI_DEEP_READS` = `40` — Deep research: sold counts read for a keyword's best 40 listings
- `HI_TP_DAILY` = `40` — background Terapeak reads a day (seasons, deep-research and best keywords)
- `HI_TP_PENDING` = `3` — background Terapeak jobs waiting at once: a hunter's paste always goes first
- `HI_HS_PER_HOUR` = `20` — candidate supplier searches the resident AliExpress reader may take an hour
- `HI_SEASONS` = 
```js
[
 { m: 1, title: 'January — the reset', habits: 'Spending drops after Christmas; January sales; self-improvement (fitness, diet, tidying); the coldest, wettest weeks.', segs: [
 { name: 'New Year fitness', kws: ['resistance bands set', 'yoga mat thick', 'ab roller wheel', 'skipping rope', 'gym water bottle'] },
 { name: 'Declutter and organise', kws: ['drawer organiser', 'vacuum storage bags', 'under bed storage', 'cable organiser box', 'wardrobe organiser'] },
 { name: 'Winter warmth', kws: ['draught excluder', 'thermal socks', 'rechargeable hand warmer', 'hot water bottle cover', 'window insulation film'] }] },
 { m: 2, title: 'February — Valentine\u2019s and half-term', habits: 'Valentine\u2019s gifts sell in the first two weeks; Pancake Day; school half-term mid-month: indoor kids\u2019 activities.', segs: [
 { name: 'Valentine\u2019s Day (14 Feb)', kws: ['galaxy rose', 'led rose lamp', 'couples keyring', 'led photo frame', 'love jar'] },
 { name: 'Pancake Day', kws: ['pancake pan', 'batter dispenser', 'crepe maker'] },
 { name: 'Half-term indoor fun', kws: ['kids craft kit', 'slime kit', 'kids science kit', 'diamond painting kit'] }] },
 { m: 3, title: 'March — Mother\u2019s Day and spring clean', habits: 'Mother\u2019s Day (UK) is the 4th Sunday of Lent; spring cleaning; clocks go forward; seed sowing begins.', segs: [
 { name: 'Mother\u2019s Day (UK)', kws: ['jewellery box organiser', 'cosmetic bag', 'bath pillow', 'flower lamp', 'mug warmer'] },
 { name: 'Spring cleaning', kws: ['drill brush attachment', 'grout cleaning brush', 'window squeegee', 'microfibre cloths', 'spray mop'] },
 { name: 'Seed sowing', kws: ['seed starter tray', 'plant labels', 'propagator', 'grow light'] }] },
 { m: 4, title: 'April — Easter and the garden starts', habits: 'Easter holidays (two weeks) and bank holidays; garden-centre season opens; first outdoor play.', segs: [
 { name: 'Easter', kws: ['easter egg hunt kit', 'easter basket', 'bunny ears headband', 'easter decorations', 'egg decorating kit'] },
 { name: 'Garden start', kws: ['solar garden lights', 'expandable hose pipe', 'garden kneeler', 'bird feeder', 'plant support stakes'] },
 { name: 'Outdoor play', kws: ['bubble machine', 'kids kite', 'garden games', 'water beads'] }] },
 { m: 5, title: 'May — BBQ and outdoor living', habits: 'Two bank holidays; the first BBQ weekends; garden spending at its peak; camping begins.', segs: [
 { name: 'BBQ', kws: ['bbq grill mat', 'bbq tools set', 'grill cleaning brush', 'meat thermometer', 'skewers set'] },
 { name: 'Patio and garden', kws: ['patio cleaning brush', 'weed puller', 'plant pot', 'garden solar fountain', 'hanging basket'] },
 { name: 'Camping and picnics', kws: ['camping lantern', 'waterproof picnic blanket', 'cool bag', 'inflatable pillow', 'camping cookware'] }] },
 { m: 6, title: 'June — Father\u2019s Day, heat and festivals', habits: 'Father\u2019s Day is the 3rd Sunday; heatwaves; festival season; insects arrive.', segs: [
 { name: 'Father\u2019s Day', kws: ['multi tool', 'rfid wallet', 'car phone holder', 'bbq apron', 'beer glass gift'] },
 { name: 'Heatwave', kws: ['neck fan', 'usb desk fan', 'cooling towel', 'dog cooling mat', 'ice pack'] },
 { name: 'Festivals and insects', kws: ['waterproof phone pouch', 'festival poncho', 'bum bag', 'mosquito killer lamp', 'fly screen door'] }] },
 { m: 7, title: 'July — summer holidays', habits: 'Schools break in the third week; holidays abroad; paddling pools and water fights; wasps.', segs: [
 { name: 'Travel', kws: ['packing cubes', 'travel adapter uk to eu', 'toiletry bag', 'luggage scale', 'travel neck pillow'] },
 { name: 'Water fun', kws: ['water gun', 'paddling pool', 'kids sprinkler', 'beach tent', 'pool float'] },
 { name: 'Wasps and flies', kws: ['wasp trap', 'mosquito net', 'fly trap', 'insect screen window'] }] },
 { m: 8, title: 'August — back to school', habits: 'Back-to-school shopping from mid-August; exam results and university starters; the late-August bank holiday.', segs: [
 { name: 'Back to school', kws: ['pencil case', 'kids lunch box', 'kids water bottle', 'school bag', 'stationery set'] },
 { name: 'University starters', kws: ['desk organiser', 'fairy lights bedroom', 'laundry bag', 'desk lamp', 'over door hooks'] },
 { name: 'Late summer outdoor', kws: ['camping chair', 'garden lights', 'portable bbq'] }] },
 { m: 9, title: 'September — autumn at home', habits: 'Schools back; the weather cools; homes get cosy; Q4 shopping starts; hunt Halloween now.', segs: [
 { name: 'Cosy home', kws: ['fleece blanket', 'led candles', 'autumn wreath', 'cushion covers', 'hot water bottle'] },
 { name: 'Halloween (hunt now)', kws: ['halloween decorations', 'pumpkin carving kit', 'skeleton decoration', 'halloween lights', 'spider web decoration'] },
 { name: 'Back to routine', kws: ['meal prep containers', 'weekly planner', 'key holder'] }] },
 { m: 10, title: 'October — Halloween and the heating goes on', habits: 'Half-term; Halloween on the 31st; clocks go back; damp and condensation; Christmas hunting starts.', segs: [
 { name: 'Halloween (31 Oct)', kws: ['halloween decorations', 'pumpkin carving kit', 'halloween costume kids', 'halloween lights', 'trick or treat bag'] },
 { name: 'Damp and draughts', kws: ['moisture absorber', 'window vacuum', 'draught excluder', 'radiator reflector', 'condensation cleaner'] },
 { name: 'Dark evenings', kws: ['motion sensor light', 'led night light', 'rechargeable torch', 'head torch'] }] },
 { m: 11, title: 'November — Bonfire Night, Black Friday, Christmas begins', habits: 'Bonfire Night (5 Nov); Black Friday and Cyber Monday; Christmas decorations and gifts start; delivery dates begin to matter.', segs: [
 { name: 'Bonfire Night', kws: ['glow sticks', 'kids ear defenders', 'light up toys', 'hand warmers'] },
 { name: 'Christmas decorations', kws: ['christmas lights battery', 'christmas tree decorations', 'led window lights', 'christmas table decorations', 'christmas wreath'] },
 { name: 'Gifts for Black Friday', kws: ['gadget gifts for men', 'gifts for her', 'mini projector', 'karaoke microphone', 'galaxy projector'] }] },
 { m: 12, title: 'December — Christmas and New Year', habits: 'Gifts and stocking fillers sell until the delivery cut-off (mid-December: our China delivery needs listings live by late November); party season; Boxing Day sales.', segs: [
 { name: 'Stocking fillers', kws: ['stocking fillers', 'secret santa gifts', 'novelty mug', 'fidget toys', 'kids stocking toys'] },
 { name: 'Christmas home', kws: ['wrapping paper storage', 'christmas tree stand', 'christmas table runner', 'christmas lights'] },
 { name: 'New Year\u2019s Eve parties', kws: ['party decorations', 'balloon garland', 'new year party supplies', 'photo booth props'] }] },
]
```
 — the UK buying year: what sells in each month and the keywords to watch. A season is hunted 6–8 weeks before its peak (our China delivery takes 7–10 days, so a listing must be live and ranked before the rush).
- `HI_SEASONS_MORE` = 
```js
{
 1: [
 { name: 'Damp, mould and condensation', kws: ['dehumidifier bags', 'mould remover gel', 'window condensation absorber', 'moisture trap'] },
 { name: 'The car in winter', kws: ['windscreen frost cover', 'car ice scraper', 'car boot organiser', 'steering wheel cover', 'car seat gap filler'] },
 { name: 'Healthy habits', kws: ['water bottle with time markings', 'posture corrector', 'massage ball', 'pill organiser weekly', 'foam roller'] },
 { name: 'Pets in winter', kws: ['dog coat waterproof', 'pet heating pad', 'dog paw cleaner', 'cat window perch'] }],
 2: [
 { name: 'Gifts for him and her', kws: ['personalised keyring', 'preserved rose', 'heart necklace', 'bath bomb gift set', 'scratch off poster'] },
 { name: 'Winter self-care', kws: ['heated eye mask', 'foot file', 'facial steamer', 'silk pillowcase', 'gua sha set'] },
 { name: 'Ramadan and Eid (hunt now)', kws: ['ramadan decorations', 'eid decorations', 'ramadan calendar', 'eid gift bags', 'prayer mat'] },
 { name: 'Garden planning', kws: ['seed storage box', 'garden gloves', 'bird nest box', 'heated propagator'] }],
 3: [
 { name: 'Easter (hunt now)', kws: ['easter egg hunt kit', 'easter tree decorations', 'easter craft kit', 'easter bunny decoration'] },
 { name: 'Home refresh', kws: ['peel and stick wallpaper', 'shelf liner', 'door draught strip', 'furniture pads', 'sofa cover'] },
 { name: 'Car spring clean', kws: ['car cleaning gel', 'car vacuum cleaner', 'microfibre car cloth', 'car seat organiser', 'wheel brush'] },
 { name: 'Allergies and pet hair', kws: ['pet hair remover', 'lint roller', 'window pollen screen', 'pet grooming brush'] }],
 4: [
 { name: 'Bank holiday DIY', kws: ['paint roller set', 'tool organiser', 'magnetic wristband', 'spirit level', 'sanding block'] },
 { name: 'Garden pests and weeds', kws: ['slug trap', 'bird netting', 'cat repellent', 'garden fleece', 'weed membrane'] },
 { name: 'Cycling and running', kws: ['bike phone holder', 'bike lights set', 'running belt', 'reflective vest', 'bike saddle cover'] },
 { name: 'Pets in spring', kws: ['pet grooming glove', 'dog poo bag holder', 'cat grass kit', 'dog lead retractable'] }],
 5: [
 { name: 'Sun and shade', kws: ['sun shade sail', 'parasol cover', 'windbreak', 'outdoor cushion covers'] },
 { name: 'Half-term outdoors', kws: ['kids gardening set', 'bug catcher kit', 'kids binoculars', 'outdoor chalk set', 'swing ball set'] },
 { name: 'Wedding season', kws: ['wedding guest book', 'confetti cones', 'wedding card box', 'bridesmaid gift', 'hen party accessories'] },
 { name: 'Ants, flies and moths', kws: ['ant killer', 'fly swatter', 'moth trap', 'wasp nest decoy'] }],
 6: [
 { name: 'Garden parties', kws: ['solar string lights', 'outdoor tablecloth', 'drinks dispenser', 'citronella candles', 'outdoor bunting'] },
 { name: 'Holiday packing', kws: ['passport holder', 'travel bottles set', 'beach bag', 'waterproof dry bag', 'luggage tags'] },
 { name: 'Teacher gifts and end of term', kws: ['teacher thank you gift', 'leavers gifts', 'teacher keyring', 'thank you cards pack'] },
 { name: 'Light nights and hay fever', kws: ['portable blackout blind', 'cooling pillow', 'sleep eye mask', 'ear plugs for sleep'] }],
 7: [
 { name: 'Beach and pool', kws: ['beach towel clips', 'snorkel set', 'swim goggles', 'waterproof phone case', 'sand free beach mat'] },
 { name: 'Car journeys with children', kws: ['kids car seat organiser', 'kids travel tray', 'car sun shade', 'magnetic travel games'] },
 { name: 'Watering the garden', kws: ['hose spray gun', 'drip irrigation kit', 'watering spikes', 'garden hose reel', 'water butt tap'] },
 { name: 'Hot nights', kws: ['clip on fan', 'cooling mat', 'mosquito net bed', 'ice cube tray'] }],
 8: [
 { name: 'School uniform and labels', kws: ['school name labels', 'school shoe bag', 'pe bag', 'insulated lunch bag', 'pencil grips'] },
 { name: 'The first student kitchen', kws: ['microwave cover', 'collapsible colander', 'food bag clips', 'fridge organiser', 'student kitchen set'] },
 { name: 'Harvest and preserving', kws: ['jam jars', 'vegetable storage bags', 'apple picker', 'herb scissors'] },
 { name: 'Bank holiday camping', kws: ['heavy duty tent pegs', 'camping stove windshield', 'camping fairy lights', 'sleeping bag liner'] }],
 9: [
 { name: 'Christmas (hunt now)', kws: ['christmas decorations', 'advent calendar fillers', 'christmas eve box', 'elf props', 'christmas lights'] },
 { name: 'The autumn garden', kws: ['leaf grabber', 'garden waste bags', 'bulb planter', 'plant frost cover', 'squirrel proof bird feeder'] },
 { name: 'Home office and study', kws: ['laptop stand', 'monitor riser', 'desk mat', 'cable clips', 'book stand'] },
 { name: 'Heating bills', kws: ['radiator fan', 'chimney draught excluder', 'thermal curtain liner', 'door bottom seal'] }],
 10: [
 { name: 'Bonfire Night (hunt now)', kws: ['led foam sticks', 'sparkler holder', 'glow sticks', 'kids ear defenders'] },
 { name: 'Christmas early birds', kws: ['personalised santa sack', 'christmas jumper lights', 'advent calendar fillers', 'christmas eve box', 'elf props'] },
 { name: 'Diwali', kws: ['diwali decorations', 'rangoli stencils', 'led tea lights', 'diya lamps'] },
 { name: 'The car before winter', kws: ['windscreen cover', 'heated car seat cushion', 'car emergency kit', 'car de-icer scraper'] }],
 11: [
 { name: 'Advent and the elf', kws: ['advent calendar fillers', 'elf props', 'christmas eve box fillers', 'reindeer food bags'] },
 { name: 'Wrapping and cards', kws: ['wrapping paper roll', 'christmas gift bags', 'gift tags', 'ribbon rolls', 'christmas cards pack'] },
 { name: 'Warm gifts', kws: ['heated blanket', 'wearable blanket hoodie', 'heated slippers', 'usb heated gloves', 'thermal hat'] },
 { name: 'Party season', kws: ['christmas party games', 'christmas photo booth props', 'fill your own crackers', 'table confetti'] }],
 12: [
 { name: 'The January reset (hunt now)', kws: ['resistance bands set', 'drawer organiser', 'vacuum storage bags', 'yoga mat thick', 'weekly planner'] },
 { name: 'Valentine\u2019s (hunt now)', kws: ['galaxy rose', 'led rose lamp', 'couples keyring', 'preserved rose', 'heart necklace'] },
 { name: 'New gadgets need accessories', kws: ['tablet stand', 'earphone case', 'screen cleaner kit', 'phone stand desk'] },
 { name: 'Cold snap', kws: ['ice grips for shoes', 'snow shovel', 'pipe insulation', 'thermal gloves', 'grit salt spreader'] }],
}
```
 — 24 Dec 2026 (owner: "give the seasons more strength, diversity and product range — keywords are the prime focus"): four more segments a month, merged into the calendar above — the home, the car, pets, the garden, school, parties, the faith calendar, and the NEXT season's products marked "hunt now" (China delivery plus ranking needs 6–8 weeks). Every keyword joins the scanner's list once (source 'season', seed season:
- `HI_LUNAR` = 
```js
{
 2027: { cny: '2027-02-06', ramadan: '2027-02-08', eid: '2027-03-10', diwali: '2027-10-29' },
 2028: { cny: '2028-01-26', ramadan: '2028-01-28', eid: '2028-02-27', diwali: '2028-10-17' },
}
```
 — ---------- the UK selling calendar: the dates a hunter works back from (24 Dec 2026) ---------- Easter moves, so it is worked out (the Gregorian computus) and Shrove Tuesday (47 days before) and Mothering Sunday (21 days before) follow it; Father's Day is the third Sunday of June; Black Friday the day after the fourth Thursday of November. The lunar dates (Chinese New Year, Ramadan, Eid, Diwali) are held per year and
- `HI_DEFAULT_RULES` = 
```js
{
 general: {
 label: 'General', note: 'the house General-campaign bar: under 20,000 competitors, price from £5, a listing that moves',
 price_min: 5, price_max: 30, sweet_lo: 8, sweet_hi: 15, competitors_max: 20000,
 vel_target: 1.0, min_profit: 3, ad_cost: 2.0, seller_fb_min: 97, str_min: 0, suppliers_min: 1,
 seller_score_max: HI_SELLER_BIG, weights: { demand: 25, margin: 20, competition: 15, price: 10, trend: 10, supplier: 10, risk: 10 },
 },
 strict: {
 label: 'Strict', note: 'the hunters\u2019 final criteria (Dec 2026): STR 15%+, eBay price £8–15, £3–4 after fees and CPC, 3+ suppliers at 4.3+ with 1,000+ sold',
 price_min: 8, price_max: 15, sweet_lo: 8, sweet_hi: 15, competitors_max: 20000,
 vel_target: 2.0, min_profit: 4, ad_cost: 2.0, seller_fb_min: 98, str_min: 15, suppliers_min: 3,
 seller_score_max: HI_SELLER_BIG, weights: { demand: 25, margin: 25, competition: 15, price: 10, trend: 5, supplier: 10, risk: 10 },
 },
}
```

- `HI_WAITING` = 
```js
[
 { key: 'supplier_search', chrome: 'partly', chrome_note: 'Running since 19 Dec 20:42 UK (Hasib ticked the search page\u2019s robot check): the 2 best-scored candidates with no fleet match are searched each hour and their top suppliers read. If the check comes back, searches pause until he ticks it again.', label: 'Supplier search for every candidate', deficiency: 'moderate',
 today: 'Every candidate is matched against the fleet\u2019s own supplier links by title (instant). Candidates with no fleet match are searched on AliExpress by the office-PC reader. Since 24 Dec the search is by PICTURE: the listing\u2019s own eBay photo goes into AliExpress\u2019s search by image, each result\u2019s photo is compared with it, and the row says identical, close, title only or different. Shortlisted rows first, then drop-ship sellers\u2019 winners.',
 after: 'Every candidate gets its AliExpress search in seconds — all of them, every day.' },
 { key: 'supplier_bar', chrome: 'partly', chrome_note: 'Every supplier page read in Hasib\u2019s Chrome gives rating, sold, store feedback and ship-to-UK. New candidates still need the search page (see above).', label: 'The 3–5 suppliers at 4.3+ / 300–1,000+ sold gate', deficiency: 'moderate',
 today: 'Known only for candidates the reader has searched (it opens up to four supplier pages each). Elsewhere the gate reads "unknown" and the Strict preset holds the score back.',
 after: 'Rating, orders, store feedback and ship-to-UK for every supplier of every candidate.' },
 { key: 'supplier_price', chrome: 'covered', chrome_note: 'The live price is read on every supplier page opened in Hasib\u2019s Chrome (12 links an hour).', label: 'Exact supplier price → exact margin', deficiency: 'minor',
 today: 'Real where the fleet or the reader has read the page. Elsewhere the cost is ESTIMATED from our own approved hunts\u2019 cost-to-price ratio and the row says so.',
 after: 'Live SKU price per candidate, so every profit figure is exact.' },
 { key: 'sku_stock', chrome: 'covered', chrome_note: 'Since 19 Dec every page read in Hasib\u2019s Chrome reports stock for EVERY variation: count, lowest, total, how many out or under 5.', label: 'Variation (SKU) stock — 25+ at one supplier, 50+ across', deficiency: 'major',
 today: 'The reader reads the quantity of the variant the page opens on, not every SKU. Variation items therefore show one quantity, not the spread.',
 after: 'Stock per SKU for each supplier — the hunters\u2019 "all variations available" rule becomes automatic.' },
 { key: 'delivery', chrome: 'covered', chrome_note: 'Delivery date, free shipping and Choice are read on every page in Hasib\u2019s Chrome.', label: 'Delivery promise and UK-warehouse flag per supplier', deficiency: 'minor',
 today: 'The reader reads the shipping block (delivery date, free shipping, Choice) on every page it opens.',
 after: 'Structured delivery days and warehouse country for every supplier, no page needed.' },
 { key: 'supplier_trend', chrome: 'covered', chrome_note: 'The sold count is stored on every hourly read, so each supplier\u2019s trend builds from repeat visits.', label: 'Supplier order trend (is the source itself rising)', deficiency: 'minor',
 today: 'The page\u2019s own "sold" text is read at each visit; a trend appears only after repeat visits.',
 after: 'Order volume per supplier with history.' },
 { key: 'supplier_watch', chrome: 'partly', chrome_note: 'Suppliers of selling listings are re-read hourly in Hasib\u2019s Chrome. Candidate suppliers wait for the search page.', label: 'Price and stock alerts on candidates\u2019 suppliers', deficiency: 'moderate',
 today: 'Only the suppliers of SELLING listings are re-read daily (Supplier problems). Candidate suppliers are read once.',
 after: 'Daily re-read of every candidate\u2019s suppliers inside the budget.' },
]
```
 — the elements that wait for the AliExpress API, each with how it works TODAY and the deficiency that leaves
- `HI_CAND_UPSERT` = 
```js

 'INSERT INTO hi_candidates (item_id, rest_id, title, price, image, url, seller, seller_fb, seller_score, category_id, category, condition, location, created, free_ship, ship_cost, kw, kws, first_seen, last_seen, seen, rank, is_new, updated_at) ' +
 "VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,'|'||?17||'|',?18,?18,1,?19,?20,?18) " +
 'ON CONFLICT(item_id) DO UPDATE SET rest_id = excluded.rest_id, title = excluded.title, price = excluded.price, ' +
 "image = CASE WHEN excluded.image != '' THEN excluded.image ELSE hi_candidates.image END, url = excluded.url, seller = excluded.seller, seller_fb = excluded.seller_fb, seller_score = excluded.seller_score, " +
 "category_id = CASE WHEN excluded.category_id != '' THEN excluded.category_id ELSE hi_candidates.category_id END, category = CASE WHEN excluded.category != '' THEN excluded.category ELSE hi_candidates.category END, " +
 "created = CASE WHEN excluded.created != '' THEN excluded.created ELSE hi_candidates.created END, free_ship = excluded.free_ship, ship_cost = excluded.ship_cost, " +
 "kws = CASE WHEN instr(hi_candidates.kws, '|'||excluded.kw||'|') > 0 THEN hi_candidates.kws ELSE hi_candidates.kws||excluded.kw||'|' END, " +
 'last_seen = excluded.last_seen, seen = hi_candidates.seen + 1, rank = CASE WHEN excluded.rank > 0 AND (hi_candidates.rank = 0 OR excluded.rank < hi_candidates.rank) THEN excluded.rank ELSE hi_candidates.rank END, ' +
 'is_new = CASE WHEN excluded.is_new = 1 THEN 1 ELSE hi_candidates.is_new END, updated_at = excluded.updated_at'
```

- `HI_STOP` = `{ the: 1, and: 1, for: 1, with: 1, new: 1, set: 1, pcs: 1, pack: 1, uk: 1, free: 1, of: 1, to: 1, in: 1, on: 1, a: 1, an: 1, x: 1, by: 1, from: 1, or: 1, your: 1, our: 1, you: 1, is: 1, it: 1, at: 1, pc: 1, pce: 1, piece: 1, pieces: 1, lot: 1, kit: 1, hot: 1, sale: 1, quality: 1, high: 1, best: 1, top: 1, 2024: 1, 2025: 1, 2026: 1 }`
- `HI_CALC_CATS` = 
```js
[
 { n: 'Home, Furniture & DIY (lighting, etc.)', t: [[500, 11.9], [Infinity, 7.9]], red: 1 },
 { n: 'Home \u203a Appliances / DIY Tools & Workshop', t: [[400, 6.9], [Infinity, 3]], red: 1 },
 { n: 'Home \u203a Power Strips & Surge Protectors', t: [[250, 9.9], [Infinity, 7.9]], red: 1 },
 { n: 'Home \u203a Furniture / Bath / Plumbing', t: [[500, 10.9], [1000, 7.9], [Infinity, 3]], red: 1 },
 { n: 'Vehicle Parts & Accessories (auto electrical)', t: [[750, 9.5], [Infinity, 3]] },
 { n: 'Vehicle \u203a Tyres / GPS Sat Nav / Power Tools', t: [[750, 6.9], [Infinity, 3]] },
 { n: 'Computers, Tablets & Networking (mouse, keyboard, USB)', t: [[Infinity, 9.9]] },
 { n: 'Health & Beauty (personal care)', t: [[Infinity, 10.9]] },
 { n: 'Health \u203a Hair Extensions & Wigs', t: [[Infinity, 11.9]] },
 { n: 'Health \u203a Electronic Smoking', t: [[Infinity, 12.9]] },
 { n: 'Garden & Patio', t: [[Infinity, 10.9]] },
 { n: 'Antiques', t: [[Infinity, 10.9]] },
 { n: 'Art', t: [[Infinity, 10.9]] },
 { n: 'Baby', t: [[Infinity, 10.9]] },
 { n: 'Books, Comics & Magazines', t: [[Infinity, 9.9]] },
 { n: 'Business, Office & Industrial', t: [[Infinity, 12.5]] },
 { n: 'Cameras & Photography', t: [[Infinity, 9.9]] },
 { n: 'Cameras \u203a Camcorders/Digital/Film/Lenses', t: [[1000, 6.9], [Infinity, 3]] },
 { n: 'Clothes, Shoes & Accessories', t: [[Infinity, 11.9]] },
 { n: 'Clothes \u203a Women\'s Bags & Handbags', t: [[800, 12.9], [Infinity, 7]] },
 { n: 'Coins', t: [[450, 10.9], [Infinity, 3]] },
 { n: 'Collectables', t: [[Infinity, 10.9]], red: 1 },
 { n: 'Computers \u203a Laptops/Desktops/Tablets/Drives/Printers', t: [[1000, 6.9], [Infinity, 3]] },
 { n: 'Crafts', t: [[Infinity, 12.9]] },
 { n: 'Dolls & Bears', t: [[Infinity, 10.9]] },
 { n: 'Event Tickets', t: [[Infinity, 12.9]] },
 { n: 'Films & TV', t: [[Infinity, 9.9]] },
 { n: 'Holidays & Travel', t: [[650, 7.9], [Infinity, 3]] },
 { n: 'Jewellery & Watches', t: [[1000, 14.9], [Infinity, 4]] },
 { n: 'Jewellery \u203a Watches, Parts & Accessories', t: [[750, 12.9], [Infinity, 3]] },
 { n: 'Mobile Phones & Communication', t: [[Infinity, 9.9]] },
 { n: 'Mobile \u203a Mobile & Smart Phones', t: [[1000, 6.9], [Infinity, 3]] },
 { n: 'Music', t: [[Infinity, 9.9]] },
 { n: 'Musical Instruments & DJ Equipment', t: [[Infinity, 10.9]] },
 { n: 'Pet Supplies', t: [[Infinity, 12.9]] },
 { n: 'Pottery, Ceramics & Glass', t: [[Infinity, 10.9]] },
 { n: 'Sound & Vision', t: [[Infinity, 9.9]] },
 { n: 'Sound \u203a TVs/Headphones/HiFi/Home Cinema', t: [[1000, 6.9], [Infinity, 3]] },
 { n: 'Sporting Goods', t: [[Infinity, 10.9]] },
 { n: 'Sports Memorabilia', t: [[Infinity, 10.9]] },
 { n: 'Stamps', t: [[Infinity, 10.9]] },
 { n: 'Toys & Games', t: [[Infinity, 10.9]] },
 { n: 'Toys \u203a Tents', t: [[250, 10.9], [Infinity, 7.9]] },
 { n: 'Video Games & Consoles', t: [[Infinity, 9.9]] },
 { n: 'Video Games \u203a Consoles', t: [[400, 6.9], [Infinity, 2]] },
 { n: 'Wholesale & Job Lots', t: [[Infinity, 12.9]] },
 { n: 'Everything Else', t: [[Infinity, 12.9]] },
]
```
 — HI-CALC-BEGIN
- `HI_CALC_AUTO` = 
```js
[
 [/\b(magsafe|phone case|flip case|wallet case|armou?r case|silicone case|bumper case|case for (iphone|samsung|galaxy|pixel|xiaomi)|screen protector|tempered glass)\b/, 'Mobile Phones & Communication'],
 [/\b(car charger|usb c? ?car|car hud|head up display|car power inverter|dash ?cam|car fuse|tire repair|tyre repair|dent (remover|repair)|car body|windscreen|wiper|car seat cover|seat belt|car mount|car holder|obd)\b/, 'Vehicle Parts & Accessories (auto electrical)'],
 [/\b(usb (charger|hub|adapter|cable)|wall charger|fast charg|power bank|charging (station|dock|cable)|wifi adapter|usb wifi|bluetooth (adapter|dongle|receiver))\b/, 'Computers, Tablets & Networking (mouse, keyboard, USB)'],
 [/\b(watch strap|watch band|watch case|smart ?watch)\b/, 'Jewellery & Watches'],
 [/\b(camping|lantern|torch|headlamp|head torch|sleeping bag|hiking|trekking)\b/, 'Sporting Goods'],
 [/\b(sandpaper|sander sheet|abrasive|clamp meter|multimeter|soldering|glue gun|glue tabs|repair kit|allen key|hex key|spanner|wrench|socket set|hook rack|wall hook|coat hook|door holder)\b/, 'Home \u203a Appliances / DIY Tools & Workshop'],
 [/\b(led strip|motion sensor (light|strip)|pir |night ?light|ceiling (light|fan)|solar light|fairy light)\b/, 'Home, Furniture & DIY (lighting, etc.)'],
 [/\b(nail clipper|toe nail|pedicure|manicure|abdominal trainer|resistance (band|tube)|massage gun)\b/, 'Health & Beauty (personal care)'],
 [/\b(card holder|rfid)\b/, 'Clothes \u203a Women\'s Bags & Handbags'],
 [/\b(backpack|rucksack|school bag)\b/, 'Clothes \u203a Women\'s Bags & Handbags'],
 [/\b(wig|hair extension|toupee|hairpiece)\b/, 'Health \u203a Hair Extensions & Wigs'],
 [/\b(vape|e-?cig|e-?liquid|smoking)\b/, 'Health \u203a Electronic Smoking'],
 [/\b(extension lead|power strip|surge protect|extension socket|usb socket|wall socket|plug adaptor|plug adapter)\b/, 'Home \u203a Power Strips & Surge Protectors'],
 [/\b(drill|grinder|sander|saw|screwdriver set|tool kit|heat gun|welder|air compressor|kettle|toaster|microwave|air fryer|blender|vacuum|hoover|dehumidifier|heater|iron\b)/, 'Home \u203a Appliances / DIY Tools & Workshop'],
 [/\b(tap|faucet|shower head|basin|toilet|plumbing|radiator|towel rail|sofa|wardrobe|drawer|bookshelf|cabinet)\b/, 'Home \u203a Furniture / Bath / Plumbing'],
 [/\b(tyre|tire|sat ?nav|gps)\b/, 'Vehicle \u203a Tyres / GPS Sat Nav / Power Tools'],
 [/\b(car|van|motorbike|motorcycle|vehicle|number plate|wing mirror|bumper|headlight|12v|24v)\b/, 'Vehicle Parts & Accessories (auto electrical)'],
 [/\b(laptop|desktop pc|macbook|chromebook|tablet\b|ssd|hard drive|printer)\b/, 'Computers \u203a Laptops/Desktops/Tablets/Drives/Printers'],
 [/\b(mouse|keyboard|usb|hdmi|ethernet|router|webcam|monitor stand|laptop stand|hub\b|network)\b/, 'Computers, Tablets & Networking (mouse, keyboard, USB)'],
 [/\b(iphone|samsung galaxy|smartphone|smart phone)\b/, 'Mobile \u203a Mobile & Smart Phones'],
 [/\b(phone case|phone holder|phone mount|screen protector|charger|charging cable|power bank|sim\b)\b/, 'Mobile Phones & Communication'],
 [/\b(headphone|earphone|earbud|speaker|soundbar|tv\b|television|home cinema|hi-?fi)\b/, 'Sound \u203a TVs/Headphones/HiFi/Home Cinema'],
 [/\b(camera|camcorder|lens|tripod)\b/, 'Cameras & Photography'],
 [/\b(watch\b|watches|bracelet|necklace|ring\b|earring|jewellery|jewelry)\b/, 'Jewellery & Watches'],
 [/\b(dog|cat\b|pet\b|puppy|kitten|bird cage|aquarium|hamster)\b/, 'Pet Supplies'],
 [/\b(garden|patio|plant pot|planter|lawn|hose|greenhouse|parasol|gazebo|bbq|barbecue)\b/, 'Garden & Patio'],
 [/\b(toy|lego|doll house|puzzle|board game|kids game)\b/, 'Toys & Games'],
 [/\b(games? console|playstation|\bps[45]\b|xbox|nintendo)\b/, 'Video Games & Consoles'],
 [/\b(baby|pram|pushchair|stroller|cot\b|nappy)\b/, 'Baby'],
 [/\b(dress|shirt|jacket|shoes|trainers|boots|jeans|hoodie|clothing)\b/, 'Clothes, Shoes & Accessories'],
 [/\b(handbag|shoulder bag|tote bag|clutch)\b/, 'Clothes \u203a Women\'s Bags & Handbags'],
 [/\b(massager|trimmer|shaver|epilator|nail\b|makeup|skincare|toothbrush|hair dryer|straightener|curler)\b/, 'Health & Beauty (personal care)'],
 [/\b(tent\b|tents)\b/, 'Toys \u203a Tents'],
 [/\b(bike|bicycle|dumbbell|yoga|fishing|golf|tennis|gym\b|fitness)\b/, 'Sporting Goods'],
 [/\b(office chair|desk\b|stationery|filing|warehouse|packaging)\b/, 'Business, Office & Industrial'],
 [/\b(lamp|light|lighting|led strip|bulb|chandelier|curtain|rug\b|cushion|mirror|shelf|shelving|storage box|clock)\b/, 'Home, Furniture & DIY (lighting, etc.)'],
]
```
 — the calculator's own title rules (its OC_AUTO list), most specific first
- `HA_BRANDS` = `/\b(disney|nike|adidas|apple|iphone|samsung|lego|marvel|pokemon|pok[eé]mon|pikachu|barbie|dyson|stanley|yeti|bosch|philips|sony|xiaomi|huawei|gucci|chanel|hello kitty|sanrio|harry potter|star wars|nintendo|playstation|xbox)\b/gi` — ---------- hunt auto-fill (19 Dec 2026, owner: "staff give the eBay link and the AliExpress link, you research and fill every block of the New hunt form") ---------- eBay side runs here at once (Browse API, ~10 calls a hunt, inside the hi budget); the AliExpress side and the writing (title, description, supplier links 2/3, source price) are queued in ha_jobs for the hourly pass in Hasib's Chrome.
- `HA_STAGES` = `['tp', 'main', 'backups', 'write']` — write = the reader's listing title + description, filed last (20 Dec)
- `HA_JS` = 
```js
{
 ali: String.raw`/* M98M hunt auto-fill — AliExpress page readers, served by the engine at /hi/js/ali.mjs (20 Dec 2026).
 The resident reader in Hasib's Chrome calls: await (await import(url)).read() on a product page, and .search() on a
 search page: a 90-character call instead of typing 3.5 KB of script into every tool call. Read-only. */
const sleep = (ms) => new Promise((z) => setTimeout(z, ms))
```
 — the engine-served page readers (source: m98m-supplier-reader\hi_js\*.mjs, embedded verbatim)
- `ROBOT` = `/check if you are a robot|I'm not a robot|slide to verify|verify you are human/i`
- `ENGINE` = `'https://m98m-engine.m98m786.workers.dev'` — 20 Dec (owner: "speed up"): the page files its own reads to the engine (POST /hi/af with the job's one-off token), so the reader types no result — it only steers the tab. Each call answers with the engine's short JSON.
- `CAM` = `'[class*="picture-search-btn"]'`
- `ENGINE` = `'https://m98m-engine.m98m786.workers.dev'`
- `HI_SPELL` = `{ colour: 'color', coloured: 'colored', colours: 'color', jewellery: 'jewelry', grey: 'gray', tyre: 'tire', tyres: 'tire', aluminium: 'aluminum', centre: 'center', metre: 'meter', metres: 'meter', litre: 'liter', litres: 'liter', mould: 'mold', moulds: 'mold', fibre: 'fiber', pyjamas: 'pajama', pyjama: 'pajama', cosy: 'cozy', draught: 'draft', armour: 'armor', flavour: 'flavor', odour: 'odor', harbour: 'harbor', neighbour: 'neighbor', plough: 'plow', kerb: 'curb', doughnut: 'donut', moustache: 'mustache', storey: 'story', cheque: 'check', catalogue: 'catalog', analogue: 'analog', dialogue: 'dialog', programme: 'program', licence: 'license', defence: 'defense', practise: 'practice', travelling: 'traveling', traveller: 'traveler', jeweller: 'jeweler' }` — how much of an eBay title's own words a supplier's title carries, 0–100. Measured one way (an AliExpress title is long and stuffed), plural- and spelling-tolerant (organiser = organizer), sizes and counts left out (they differ between the options of one product). -1: nothing to compare.
- `HI_MATCH_RANK` = `{ identical: 0, close: 1, title: 2, different: 3 }`
- `HI_KW_FILLER` = `/^(black|white|grey|gray|blue|red|green|pink|purple|yellow|orange|brown|beige|gold|silver|rose|clear|multi|colou?rs?|large|small|medium|mini|big|xl|xxl|size|sizes|long|short|wide|slim|thick|thin|heavy|duty|strong|soft|hard|portable|adjustable|foldable|folding|waterproof|reusable|rechargeable|universal|premium|professional|modern|style|design|type|use|home|house|indoor|outdoor|gift|gifts|men|mens|women|womens|ladies|kids|adult|adults|boys|girls|baby|one|two|three|four|five|six|pair|pairs|inch|cm|mm|ml|way|non|anti|super|extra|ultra|plus|pro|max)$/` — ---------- keyword mining (24 Dec 2026, owner: "keywords are the prime focus — continuous keyword research") ---------- Once a night (the 02:13 UK tracker run) the titles of the listings on the owner's bar are read for the phrases buyers type: every run of two and of three title words, counted across listings and across sellers. A phrase carried by 3+ winning listings from 2+ different sellers that the scanner does n
- `OFFERS_AUTO_PCT_DEFAULT` = `5` — OFFERS-AUTO-PURE-BEGIN
- `OFFERS_AUTO_PAGE` = `200` — eBay's maximum page for find_eligible_items
- `OFFERS_AUTO_PAGES_MAX` = `5` — 1,000 eligible listings an account a tick, more than any account holds
- `OFFERS_AUTO_SENDS_PER_TICK` = `300` — fleet-wide cap on sends in one invocation: a send is one subrequest
- `OFFERS_AUTO_HOLD_MS` = `60 * 60000` — a listing sent to within the hour waits: eBay's eligible list can lag a send by minutes
- `ADTOOL_PULSE_DEFAULTS` = `{ amount: 0.10, start_hour: 17, restore_hour: 7, readd_min: 20, min_unit_profit: 1 }` — ADTOOL-PULSE-PURE-BEGIN
- `ADTOOL_PULSE_CONFIG_KEYS` = `['adtool_pulse_amount', 'adtool_pulse_start_hour', 'adtool_pulse_restore_hour', 'adtool_pulse_readd_min', 'adtool_pulse_min_unit_profit', 'adtool_pulse_mode']`
- `ADTOOL_PULSE_EPOCH` = `'2026-11-19'` — Day nought of the four-day wheel. Any fixed date works, but it must NEVER move once rows exist, or every listing in the fleet changes its turn on the same evening.
- `ADTOOL_PULSE_STEPS` = `['planned', 'skipped', 'cut', 'readded', 'restored', 'done', 'lapsed']`
- `ADTOOL_PULSE_PRICE_FLOOR` = `0.99`
- `ADTOOL_PULSE_OPS` = `{ cut: 'pulse_cut', readd: 'pulse_readd', restore: 'pulse_restore', readd2: 'pulse_readd2' }` — ══ GOING LIVE (owner, 24 Nov: "make dynamic listings automation live") ══════════════════ Two answers of his shape this build, and nothing else changes: · "don't touch items in sales events" — a listing sitting in ANY promotion that has not ended is left alone. eBay's markdown clock counts fourteen days at one price and a pulse restarts it; a volume discount does not clash on paper, but his word was plain and the wid
- `ADTOOL_PULSE_TICK_BUDGET` = `60` — how many sends one five-minute tick may make, all accounts together: an evening deals about a hundred and thirty listings and the window is six hours, so the cuts are out inside a quarter of an hour and no single invocation sits on a hundred and thirty round trips
- `ADTOOL_PULSE_MAX_TRIES` = `6` — and how many times one listing's step may be tried in a day before it is left alone and said
- `ADTOOL_PULSE_MAX_TRIES_RESTORE` = `150` — except the morning pair, which put the price back: those keep trying all day, because a listing left at the cut price is the only failure here that costs money every hour it stands
- `ADTOOL_PULSE_DYNAMIC_SQL` = `"SELECT ca.listing_id AS item_id, ca.campaign_id, c.name AS campaign_name, c.account, ia.price, ia.title FROM campaign_ads ca JOIN campaigns c ON c.account = ca.account AND c.campaign_id = ca.campaign_id JOIN items_api ia ON ia.item_id = ca.listing_id WHERE (c.status LIKE '%RUNNING%' OR c.status = 'ENDING_SOON') AND ia.status = 'ACTIVE' AND c.funding_model <> 'COST_PER_CLICK' AND COALESCE(ca.ad_status, '') <> 'ARCHIVED'"` — the one membership rule every advertising page shares (ADTOOL_LIVE_AD_SQL), narrowed to its cost-per-sale branch — which is what the owner's "Dynamic and General" campaigns are

# Part H — Page by page: the rules people work by


## My desk

### Home
Your own desk: your timetable, today’s agenda and the idea box. Your tasks are on My tasks.

*Who: Everyone · Figures from: Your timetable and the day’s agenda · Checked 22 Dec 2026*

1. **You sign in with the company Google account** — New people land on a registration card instead. Management approves them before anything opens.
2. **The portal works out your screens** — Your role’s own pages, plus anything Management granted you on top. You never see a page your role may not open.
3. **You read your timetable and the agenda** — Both are set by Management. Then open My tasks for the work itself.
4. **An idea goes straight to Management** — The idea box on this page reaches Management as a notification. Product ideas for the hunters belong on the Idea box page.
5. **The page keeps itself current** — Every tab checks for a new build every 4 minutes and reloads itself once — but never while somebody has been typing in the last 10 minutes.

**Who sees what**
- Your screens = your role’s own pages plus whatever Management granted you.
- Management does not land here — they land on the live Business overview.
- A page can be hidden from the sidebar and still be reachable by a direct link; hidden has never meant blocked.

**Rules that protect your work**
- Everything you type into any field is saved as you type and poured back after a reload — a toast says “Restored N unsaved fields”.
- A finished submit clears its own saved draft.
- A portal update never reloads your tab while you were typing in the last 10 minutes.

**What feeds it, and what it feeds**
- Your role and shift: Set on Staff & accounts by Management — that single setting decides every page you can open.
- Your tasks: Are not on this page. They are on My tasks and on your department’s own task board.
- The idea you send: Goes to Management as a notification and into the general ideas list. It does not reach the Idea box page: product ideas for hunters must be entered there.
- The version check: Every 4 minutes against the build stamp; a reload is deferred while you are typing.

**If something looks wrong**
- A page you expect is missing → your role is what decides it; ask Management to grant it on Staff & accounts.
- Work you finished is still listed → either it was not submitted, or it is submitted and still waiting for approval. No task closes until it is approved.
- Your typing vanished → it did not: reload and read the toast, which says how many fields were restored.

**What is actually on it**
- For Management and the Ops Head: Three tiles (Yesterday, Late right now, Customer Service needs our reply) and Team today: attendance and the 4-hourly reports.
- Your timetable: The shift Management set for you — it is also what the attendance log is measured against.
- Today’s agenda: What the company is doing today, written by Management.
- The idea box: Goes to Management as a notification.

**Things people get caught by**
- Management does not land here — they and the Ops Head land on the live Business overview. Listers, hunters, order processors, the Advertising Manager and CS each land on their own department’s task board. Only other roles, such as a Team Lead, land on Home.
- A page missing from your sidebar is not blocked — hidden and blocked have never been the same thing; a direct link still opens it if your role may see it.
- Everything you type anywhere in the portal is saved as you type and poured back after a reload; a toast tells you how many fields were restored.
- A new build never reloads your tab while you were typing in the last 10 minutes.

### My tasks
Every job that has been given to you, from every department, in one list.

*Who: Everyone · Figures from: The task store in the Engine, mirrored from the work sheets · Checked 22 Dec 2026*

1. **A task is created** — Either a person assigns it, or a rule raises it — a new listing that needs its campaign set, a 7-day revision the Advertising Manager decided, a hunt sent back.
2. **It lands on the right desk** — Each department has its own task board as the first page of that department, and the task also appears here, on yours.
3. **You open it and do the work** — The task carries the listing, the order or the case it is about, so you do not have to go looking.
4. **You submit it, and it waits for approval** — The person who assigned it, or Management, approves it or returns it with a written reason. Nothing closes by itself.
5. **Is it still sitting there?** — Rules re-ring as a pile grows.
   - Order unprocessed past 1 working day → letters the Order Processors and Ops Head
   - An eBay account with no order for over an hour, 10:00–23:00 UK → letters Management

**How tasks appear**
- People assign them, and rules raise them by themselves: a new listing’s campaign, a decided 7-day revision, a hunt sent back. Unprocessed orders and missing supplier links come as letters.
- Every department’s own task board is the first page of that department — the same tasks, grouped by who owns them.

**Chasing**
- processWatch runs at half past every hour: any order unprocessed past one UK working day letters the Order Processors and the Ops Head, and re-rings as the pile grows.
- It stays silent until the data has landed at least once, so it can never cry wolf about a feed that has not run.

**Judging a pile of tasks**
- When is it due: The list is sorted by deadline, soonest first, on Pakistan time.
- Is it a rule or a person: A rule-raised task repeats until its cause is fixed; a person-assigned one does not.
- Is it blocked: Hand it back with the reason rather than holding it — a held task is invisible to everybody else.
- Does it have a twin: Your My tasks and your department board show the SAME job. Submitting it once is enough, and it clears from both when it is approved.

**Where a task can come from**
- A person assigns it — Management, a Team Lead, or a desk hand-off.
- A rule raises it: a new listing that needs its campaign set, a 7-day revision once the Advertising Manager has decided it, a hunt sent back. An unprocessed order or a missing supplier link rings as a letter, not a task, and the 72-hour revision is retired.
- An approval becomes a task the moment it is granted — nobody has to pass it on by hand.

**The chasing rules**
- Unprocessed order: Past one UK working day the Order Processors and the Ops Head are letter-ed, and it re-rings as the pile grows.
- When it stays silent: Until the data has landed at least once — so a feed that never ran cannot raise a false alarm.
- Returning a submission: Needs a written reason and puts the task back to Working. Management or the Ops Head can end, withdraw or delete any task; each one is written in the activity log.

**Before you decide**
- A submission nobody has decided for 12 hours is escalated to Management, once per task.

### Department task boards
The first page of every department — Advertising tasks, Order tasks, Listing tasks, Hunting tasks, CS tasks. The same board, filled with that department’s own work.

*Who: Everyone on their own department’s board; Management, Ops Head, Team Lead and Sales Operations open all five · Figures from: The task store · Checked 22 Dec 2026*

1. **Your department decides where you land** — A Product Hunter lands on Hunting tasks, an Order Processor on Order tasks, an Advertising Manager on Advertising tasks, and so on. Management lands on the Business overview instead.
2. **The board counts that department’s open work** — Open, overdue, the oldest waiting, who carries how many, and the last 12 finished. It does not list the open jobs.
3. **You do the work in My tasks** — Nothing can be opened or handed back on this board.
4. **One board per department, never two lists of the same work** — What is on your own My tasks is the same job seen from your side.

**The five boards**
- Advertising tasks · Order tasks · Listing tasks · Hunting tasks · CS tasks.
- Each is the first entry of its department in the sidebar, so a person opens the portal on their own work.

**What raises work on each board**
- Advertising: Campaign set-up, CPC research, Potential CPC reviews, loss reviews and keyword documents.
- Orders: Only old supplier-link tasks, and no new ones are raised since 14 October. Unprocessed orders ring as alerts and are not counted here.
- Listings: New listings, listing revisions and listings to end.
- Hunting: Hunts sent back for revision. Missing-link tasks are no longer raised.
- CS: Query tasks only. Cases, refunds and replacements are worked on their own pages.

**Who lands where**
- Product Hunter: Hunting tasks
- Order Processor: Order tasks
- Advertising Manager: Advertising tasks
- Item Lister: Listing tasks
- CS: CS tasks
- Management / Ops Head: The live Business overview

**Worth knowing**
- The board is the first entry of its department in the sidebar, so a person opens the portal on their own work.
- The same job appears on your own My tasks — it is one task seen from two sides, never two lists to clear.

**Before you decide**
- Overdue counts a task only once it is a full 24 hours past its deadline, and never while it is waiting for approval.

### Pending approvals
The submitted tasks and hunts waiting on a decision, oldest first.

*Who: Management, Ops Head and Team Lead · Figures from: Submitted tasks and the hunt queue. Management sees every submitted task; others only the ones they assigned · Checked 22 Dec 2026*

1. **Submitted tasks and waiting hunts land in one list** — It is the Waiting on you tab of the Management desk; this page takes you there.
2. **Oldest first** — So nothing is approved simply because it is near the top.
3. **You decide tasks in place** — Approve, or return with a comment. A hunt opens Hunt approvals, because it needs an account, a lister, an ad type and a deadline.
4. **Each tile is the count of the list it opens** — If a tile says eleven, pressing it shows eleven rows. The tile and the list can never disagree.

**Rules**
- A tile’s number IS its list — the same read answers both.
- Approving a submitted task completes it; a follow-on task is raised only when there is a next step.
- A return always carries the reason, so the work comes back fixable rather than guessed at.

**Before you approve**
- Read what the refusal would cost: approving a submitted task closes it as completed. An approved listing revision also raises the campaign task.
- A hunt is judged against the £4 profit principle; keywords against the competitor list; a refund against the order’s own earning.
- New staff are not approved here — that is done on Staff & accounts.
- If you are not the right person to judge it, return it with the reason rather than approving to clear the list.

**How the gate behaves**
- Order: Oldest first, always.
- A tile: Is the count of the list it opens — press one saying eleven and eleven rows open.
- An approval granted: Closes that task as completed. A new task follows only when the work has a next step, or it was a listing revision.
- A return: Always carries its reason, so the work comes back fixable rather than guessed at.

**What comes through this one gate**
- Submitted tasks, waiting hunts, and listers’ requests to reject a product. Refunds, replacements and new staff are decided on their own pages.
- Oldest first, always — so nothing is approved merely because it sits near the top.
- A tile’s number is its list: press a tile saying eleven and eleven rows open. The count and the list are one read.

### My reports
The report each person files through the day, and the grid that shows who has filed.

*Who: Everyone has their own; Management, Ops Head and Team Lead see the grid · Figures from: The reporting checkpoints · Checked 22 Dec 2026*

1. **Checkpoints come round through the shift** — Four-hourly. Your page shows which are due, which are in and which are missed.
2. **You file what you did** — The counts and a summary; the last report of the shift also needs the value-addition line.
3. **Every label on the page comes from the server** — The count fields, the prompt and the grid legend are never written into the screen, so a change to the reporting rules appears here by itself.
4. **Managers read the grid** — Everybody’s filings in one picture, folded inside Staff performance.

**Rules**
- Two reports a shift: 18:30 and 23:15 for Shift 1, 01:00 and 06:00 for Shift 2 (Pakistan time).
- The fields are the server’s, never this page’s — nothing here can drift from the rules.
- A missed checkpoint stays visible as missed; it does not roll up into the next one.

**What the grid tells Management**
- A gap in a row: A checkpoint missed — and it stays missed; it does not roll into the next one.
- The colours: Green on time, amber late, red missed.
- The value-addition line: The one field worth reading properly — counts say activity, this says contribution.

**How reporting runs**
- Cadence: Two reports a shift, about four hours apart, Pakistan time: Shift 1 at 18:30 and 23:15, Shift 2 at 01:00 and 06:00.
- What you file: The counts for your department and a summary. The value-addition line is required on the last report of the shift only.
- The labels: Count fields, the prompt and the grid legend all come from the server, so a change to the rules shows up here by itself.
- A missed checkpoint: Stays visible as missed. It does not roll into the next one.

**Before you decide**
- A report is late more than 20 minutes after its checkpoint and missed once the next checkpoint arrives. A missed report does not lock the portal.

## Management

### Management desk
The approvals and the pending work that only Management can clear.

*Who: Management, Ops Head and Team Lead (Manage a task is Management and Ops Head only) · Figures from: The Engine’s pending queues · Checked 22 Dec 2026*

1. **Anything needing Management arrives here** — New people waiting for access, department items waiting for a decision, letters nobody has acted on.
2. **You approve or refuse** — A new person’s role and shift are set on Staff & accounts, which the Registrations tile opens.
3. **Letters are filed by the nightly battery** — The checks run at 02:10 UK in winter and 03:10 in summer; each failure becomes a letter in the Alerts centre, at most eight a night.
4. **Resolve a letter only after acting on it** — Mark all handled exists for a flood, not for tidying up.
5. **A missed job heals itself** — Each hour, a nightly job that has not finished since 02:00 UTC is run again, two an hour.

**The nightly battery (02:10 UK, 03:10 in summer)**
- Books match orders, per closed day.
- Books carry the 0.8 law — a slip back to pre-VAT books would overstate profit by 25%, and this catches it within a day.
- No sync job stuck failing (erroring 6 hours with no success).
- Every account feed alive — an account that sold this week but has been quiet 18 hours means a dead token or a collapse.
- Intraday ads agree with eBay’s official report; fee sanity; duplicates; future-dated rows; zero-priced listings.

**If something looks wrong**
- Open Account health first — sync problems surface there, and Validation gives a full answer in one press.
- Check the Alerts centre; the battery has almost certainly already filed a letter.
- Use the matching ops button (pull orders, request reports, re-roll books) rather than editing data by hand.

**Reading the night’s letters**
- Books vs orders failing on a closed day is the most serious one on the list — the ledger and reality have parted.
- The 0.8 law failing means profit is being overstated by 25%; it is caught within a day for that reason.
- A dead account feed beats every other letter for urgency: nothing downstream of it can be trusted.
- Ads vs eBay’s official report differing by a little is normal mid-day and not normal on a closed day.

**The nightly battery — 02:10 UK in winter, 03:10 in summer, fifteen kinds of check**
- Books match orders, per closed day.
- Books carry the 0.8 law — a slip back to pre-VAT books would overstate profit by 25%, and this catches it within a day.
- No sync job stuck failing (erroring six hours with no success).
- Every account feed alive — an account that sold this week but has been quiet 18 hours means a dead token or a collapse.
- Intraday ads agree with eBay’s official report · fee sanity · duplicates · future-dated rows · zero-priced listings.

**How it heals itself**
- Stale nightly job: At :32 each hour, six nightly jobs are checked; any that has not finished cleanly since 02:00 UTC is run again, two an hour.
- Missing backup: Letters Management by itself, and the battery rings if no backup stamp lands within 26 hours.
- A letter: Is resolved only after acting. Mark all handled appears when a type has more than three open. It is for a flood, not for tidying, and pricing or advertising letters need a note.
- First place to look: Account health, then the Alerts centre — the battery has almost certainly already filed a letter.

**Before you decide**
- Manage a task lets Management and the Ops Head end, withdraw, edit, reassign or permanently delete any task by its number; a delete cannot be undone.

### Departments
How much open work each department is carrying, counted independently and checked against itself.

*Who: Management, Ops Head and Team Lead · Figures from: The Engine’s task register · Checked 22 Dec 2026*

1. **Open work is counted per department** — Straight from the register, not from anybody’s sheet.
2. **Every 15 minutes the count is checked against a second sum** — A separately written query counts the same thing a different way. If the two disagree, Truth Check shows it as a failure.
3. **You read who is carrying what** — Each card shows its open work by person and by type. The jobs themselves are in My tasks.

**Rules**
- The cards are counts, not links.
- The cross-check runs every 15 minutes and is visible on Truth Check.
- It is the Departments tab of the Management desk.

**What a rising count means**
- One department climbing while others hold → a person is off, or a rule is raising work faster than it is cleared.
- Every department climbing → look at the feeds, not the people; something upstream is raising work wrongly.
- The 15-minute cross-check disagreeing → trust neither number until Truth Check says which path is wrong.

**The rules**
- A tile equals its list: The cards show counts only: open, overdue, oldest, by person and by type. Pressing one opens nothing.
- The cross-check: Every 15 minutes a separately written query counts the same thing a different way.
- If they disagree: Truth Check shows it as a failure. This page does not show the disagreement.
- Where it lives: The Departments tab of the Management desk, beside Waiting on you, Queues, Manage a task and Alerts.

**Before you decide**
- Overdue counts a task only once it is a full 24 hours past its deadline, and never while it is waiting for approval.

### Business overview
The whole business on one screen for any date range you choose: money, listings, advertising, returns and the health of each account.

*Who: Management and Ops Head · Figures from: Live Engine reads — orders, finances, ads, cases · Checked 22 Dec 2026*

1. **You pick the window** — A preset (today, yesterday, 3 to 7, 14 or 30 days) or your own two dates. Everything below re-reads for exactly that window.
2. **The alert strip loads first** — Anything that needs a person today sits at the very top, before any number.
3. **The money is worked out by the profit law** — Order earning = sale price minus eBay’s real fees. Raw profit = 0.8 × (order earning − AliExpress cost) − CPC ad fees. Actual profit = raw profit minus returns.
4. **The dispatch clock refreshes every minute** — Came in · processed · remaining, per account.
5. **Two screens disagree by a little on a recent day?** — That is fee completeness, not an error.
   - Recent day → some eBay fees have not landed yet — an honest fallback is used
   - Closed day → matches to the penny

**The profit law — the same on every screen**
- Order earning = sale price − eBay’s real fees (general-campaign ad fees are already inside those fees).
- Raw profit = 0.8 × (order earning − AliExpress cost) − CPC ad fees, ex VAT. The 0.8 is the VAT net: 20% owed on the sale, less the 20% reclaimed on the cost.
- Actual profit = raw profit − returns.
- All Ads incl VAT = (general + CPC) × 1.2.

**What else is on it**
- Alert strip, dispatch clock, sales chart, collective figures, today and yesterday.
- Profitability split — chart, account ranking, mini tiles.
- Advertising with the ROAS gauge; returns and cases; the account-health grid.
- A feed that is not wired yet says so rather than showing an invented number.

**If a figure looks wrong — in order**
- Is the day closed? An open day is missing eBay fees that have not landed; the gap is honest.
- Open Account health. A quiet feed shows there before it shows anywhere else.
- Open Truth Check. It recomputes the figure by separately written code and shows both answers.
- Check the Alerts centre. The nightly checks (02:10 in winter, 03:10 in summer, UK) have probably already filed a letter naming the day and the numbers.
- Only then look at the sheets — Sales analysis is the sheets, this page is the live Engine.

**What feeds it**
- Orders: Synced every 5 minutes.
- Finances and fees: Hourly.
- Ads: Today’s snapshot every 5 minutes in peak hours and every 15 outside them. eBay’s official report is asked for once a night and collected as it lands.
- Cases and returns: Hourly. Buyer messages are watched separately on every account, every 2 to 30 minutes.
- The nightly check: 02:10 UK in winter, 03:10 in summer. Fifteen tests, a letter for each failure.

**The profit law, in full**
- Order earning: Sale price − eBay’s real fees (the general-campaign ad fee is already inside those fees).
- Raw profit: 0.8 × (order earning − AliExpress cost) − CPC ad fees, ex VAT.
- Why 0.8: 20% VAT owed on the sale, less the 20% reclaimed on the cost — the net is four fifths.
- Actual profit: Raw profit − returns.
- All ads incl VAT: (general + CPC) × 1.2.

**What sits on the page, in order**
- The alert strip — anything needing a person today, above every number.
- The dispatch clock comes straight after the alerts: came in · processed · remaining, per account, refreshed every minute.
- Then sales and orders, Right now, organic against promoted, this month at a glance, and the collective figures for the dates you picked.
- Account ratings · funds and VAT · today and yesterday · advertising · returns, refunds and cases · refund history · account health · account KPIs. The live listings table is on its own page, Extras · Live listings.

**When two screens disagree**
- On a closed day this page and Sales analysis match to the penny.
- On a day still open, some eBay fees have not landed yet and an honest fallback is used — the small gap is fee completeness, not an error.
- A feed that is not wired yet says so rather than printing a zero.

### Sales analysis
The company ledger, account by account, built to the same standard as the Running Score sheet.

*Who: Management, Ops Head, Advertising Manager, CS · Figures from: The Sales Analysis sheets, mirrored every 15 minutes · Checked 22 Dec 2026*

1. **Every 15 minutes the sheets are mirrored** — The trigger fills the cache this screen reads.
2. **The screen computes nothing of its own** — What it shows is what the sheets say. If a figure looks wrong here, it is wrong in the sheet.
3. **The workbook’s own labels are used, never re-worded** — Sold · ACTUAL PROFIT (after old returns) · AliExpress Cost · All Ads incl VAT (waste inside) · RETURNS · Margin. A renamed figure would be a wrong figure.
4. **You read the KPI strip, then the ledger** — Profit is drawn against ad spend with the N/T ratio line. The chips on the tiles narrow everything to one account.

**The columns**
- Orders · Units · Raw Profit (T) · Ratio N/T · Actual Profit (V) · Ad Waste — the sheet’s own names.
- Daily books (T) = 0.8 × (order earning − cost) per account per day. Ads sit in their own column and are taken off at period level, exactly as the sheet does it.

**Why it can differ from the Business overview**
- This page is the sheets; the Business overview is the live Engine. On a closed day they match to the penny.
- On a day still open, some eBay fees have not landed, so a small gap is honest, not a bug.

**Judging a month on this page**
- Margin: Actual profit over sold. Under 10% is the line the fleet has been fighting; 15%+ is a good month.
- Ad waste: Spend that bought no order. It is inside All Ads incl VAT, so profit already carries it.
- Ratio N/T: The sheet’s own ad-to-profit line — the quickest read of whether advertising is paying.
- Returns: Taken off at period level, so a bad return month moves actual profit without touching raw.
- If a day looks impossible: It is the sheet’s own number — fix it in the sheet; this screen computes nothing.

**The workbook’s own columns — never re-worded**
- Sold: What the sheet recorded as sold.
- ACTUAL PROFIT: After old returns.
- AliExpress Cost: What was paid to the supplier.
- All Ads incl VAT: Waste is inside this figure, not beside it.
- RETURNS · Margin: As the sheet computes them.
- Raw Profit (T): 0.8 × (order earning − cost) per account per day.
- Ratio N/T: The sheet’s own ratio line, drawn against ad spend.

**Why it can differ from the Business overview**
- This page is the sheets; the Business overview is the live Engine.
- On a closed day they match to the penny; on an open day some eBay fees have not landed.
- The screen computes nothing of its own — if a figure is wrong here, it is wrong in the sheet.
- A renamed figure would be a wrong figure, so the workbook’s labels are printed exactly.

**Before you decide**
- N/T is ad pounds for each pound of profit. Under 1.00 profit outran the ads; over 1.00 the ads took more than the business kept.
- Where a workbook’s own report tile differs from its Monthly Sheet by more than £5 or 1%, both figures are shown with a note; this page uses the Monthly Sheet.

### Account report
One account over 7, 30 or 90 days. The page itself is retired: these figures sit at the foot of the Business overview.

*Who: Management and Ops Head · Figures from: The metric register — one agreed definition per figure · Checked 22 Dec 2026*

1. **You pick an account and a range** — Everything below answers for exactly that.
2. **Each figure is a registered metric** — Sold (with eBay’s own figure under it), actual profit, VAT owed, margin, AliExpress cost, how much of the range the data covers, and what is late right now.
3. **eBay’s seller standards are on Account health** — They are not drawn beside the money here.
4. **The chart draws sold bars and profit bars side by side** — Days are Pakistan days.

**Rules**
- Every number is a registered metric: one definition, used by every page that shows it.
- Coverage is printed — if part of the range has no data, you are told rather than shown a smaller total as if it were whole.
- There is no advertising panel here; use the advertising pages.

**Reading an account honestly**
- Coverage first. If the range is only part covered, every total under it is part of a month, not a month.
- Sold (sheet) against Sold (API). A gap between them means the book is behind eBay, not that sales fell.
- Late now is a live figure — it moves while you read, and it is the one that costs the account its standards.
- eBay’s own rating is not here; open Account health for it.

**Every figure on it**
- Sold: The register’s sheet figure, with eBay’s own API figure as a sub-line under it.
- Actual profit: Raw profit less returns, summed for the range.
- VAT to HMRC: What is owed on the range.
- Margin · AliExpress cost: As registered metrics, same definition everywhere.
- Coverage: How much of the range actually has data — printed, so a short total is never read as a whole one.
- Late now: What is running late at this moment.
- Rating: Not shown here — it is on Account health.

**Worth knowing**
- Every number is a registered metric: one definition, used by every page that shows it.
- The chart draws red sold bars and green profit bars side by side, by Pakistan day.
- There is no advertising panel here; use the advertising pages.

### Account health
One row per selling account with the handful of figures Management actually checks, and last night’s trend behind each.

*Who: Management and Ops Head, plus anyone given the page by name · Figures from: Live from the Engine, with the nightly snapshot behind it · Checked 22 Dec 2026*

1. **Each account is read live** — Not from a sheet — from the Engine’s own copy of eBay.
2. **Last night’s snapshot sits behind every figure** — So you see the direction, not only the level.
3. **Something looks wrong anywhere in the portal?** — This is the first page to open.
   - An account is quiet or failing → it shows here first
   - All green → the problem is on the page, not the feed
4. **Account totals live here** — The server keeps it to Management, the Ops Head and people given the page by name.

**Rules**
- Live read first, snapshot second — the trend never replaces today.
- A failing feed is named under Engine sync; the row can still show an old figure or 0.

**What a quiet account actually means**
- Sold this week but silent 18 hours → a dead token or a collapsed feed, not a quiet market. The nightly battery rings for exactly this.
- A whole account dark for days → check its ads are running and its listings are live before looking at the market; ABRT went dark on 1 December with 11 active ads against 44 paused.
- One feed stale, the rest fine → a nightly job that has not finished since 02:00 UTC is re-run hourly, two at a time; if it still shows an error, the job is failing, not missing.

**What is on each row**
- Live figures: Read from the Engine’s own copy of eBay, not from a sheet.
- Last night’s snapshot: Sits behind every figure, so you see direction as well as level.
- A feed not answering: The row keeps its last synced count, or shows 0. The error is listed under Engine sync below the table — check there before believing a figure.
- Who may open it: Management and the Ops Head, plus anyone given this page by name. For them last night’s revenue is removed, but today’s live 7-day revenue is still sent.

**How to use it**
- This is the first page to open when anything anywhere looks wrong.
- Each account is read live from the Engine, with last night’s snapshot behind each figure so you see direction as well as level.
- A feed that is failing is named under Engine sync, not on the row itself.
- Account totals live here, so the page is Management and the Ops Head, plus anyone given it by name.

**Before you decide**
- The page opens with eBay’s own seller standards and the not-as-described and not-received rates against other sellers; red means eBay rates it High or Very High.

### VAT breakdown
The whole profit law laid out as a waterfall — every line a live number, so the calculation can be read rather than trusted.

*Who: Management and Ops Head · Figures from: The profit brain, for any range, one account or all · Checked 22 Dec 2026*

1. **You choose the range and the account** — Collective or one.
2. **The sum is drawn line by line** — Sale price, eBay’s real fees, order earning, AliExpress cost, the 0.8 VAT net, CPC ad fees, returns — each a live figure, in order.
3. **VAT to HMRC is shown on its own** — At the top, for this month only and per account: 20% of (sold − eBay fees ex VAT − AliExpress − CPC ex VAT). The range and account buttons do not change it.
4. **No step is hidden** — The page exists because a profit figure with no visible arithmetic is a figure nobody can check.

**The law, in order**
- Order earning = sale price − eBay’s real fees.
- Raw profit = 0.8 × (order earning − AliExpress cost) − CPC ad fees ex VAT.
- Actual profit = raw profit − returns.
- The same law runs on the Business overview, Sales analysis and every account page — this page is where you watch it work.

**Judgement calls this page settles**
- Whether an account is earning: raw profit after the 0.8 and after CPC. It has no per-listing view — use Product sourcing & profit for one listing.
- Whether advertising is affordable for that account: the CPC line against the raw profit line, as totals.
- What is actually owed: VAT to HMRC is a separate line, not a share of profit.
- Why two screens differ by a little on a live day: the footer says how many orders have real eBay fees so far.

**The waterfall, line by line**
- Sale price: What the buyer paid.
- − eBay’s real fees: Final value fee, per-order fee, regulatory charge, general-campaign ad fee, VAT on all of them.
- = Order earning: The honest top line.
- − AliExpress cost: What the supplier was paid.
- × 0.8: 20% VAT owed on the sale less the 20% reclaimed on the cost.
- − CPC ad fees: Ex VAT.
- = Raw profit: Then minus returns gives actual profit.

**Why the page exists**
- A profit figure with no visible arithmetic is a figure nobody can check.
- The same law runs on the Business overview, Sales analysis and every account page — this is where you watch it work.

### Product Returns
Three boards on one screen: what is being returned, what buyers say never arrived, and what gets its tracking late — product by product.

*Who: Management, Ops Head, CS, Team Lead, Product Hunters and Order Processors · Figures from: The returns, cases and tracking feeds · Checked 22 Dec 2026*

1. **Products are folded across accounts by their title** — The same product listed on six shops has six item numbers; judging them apart would hide the real problem.
2. **You pick a window** — Today, yesterday, 7 days, 30 days, or all time. The reasons are shown on the row, not behind a click.
3. **Has a product crossed a line?** — Then it is pinned red at the top for a decision.
   - More than 5 returns, or more than 5 not-received, or more than 10 late → pinned red for a management decision
   - Under → listed normally
4. **You decide what happens to the product** — Not to the single order — the point of the page is the product.

**The three boards**
- Returns — item to item, with the buyer’s reason.
- Item not received — the same, for parcels buyers say never came.
- Late tracking — how many days orders take to get their first tracking number, and a permanent list of those that crossed 2 business days without one.

**The alert lines**
- More than 5 returns, more than 5 not-received, or more than 10 late-tracking orders on one product pins it red.
- Folding by title is deliberate: a duplicated listing carries a different id per shop.

**What to do with a pinned product**
- More than 5 returns → read the reasons together. One fault repeating is a supplier problem; mixed reasons are usually a listing problem.
- More than 5 not-received → look at the courier and the route on eBay Live Tracking before refunding; a slow lane is not a lost parcel.
- More than 10 late → more than 10 orders of it went 2 business days without a tracking number. Marks are permanent, counted since 21 August, so it may already be fixed.
- The decision is about the product: end it, change its supplier on Supplier sourcing, or correct its listing.

**The alert lines**
- More than 5 returns: On one product — pinned red for a management decision.
- More than 5 not-received: Same.
- More than 10 late-tracking orders: Same. All three lines count all time, not the window you picked.
- Windows: Today · yesterday · 7 days · 30 days · all time.
- Folding: Products are folded across accounts by title — the same product on six shops carries six item numbers.

**The three boards**
- Returns — item to item, with the buyer’s own reason inline.
- Item not received — the same for parcels buyers say never came.
- Late tracking — how many days orders take to get their first tracking number, and a permanent list of those that crossed 2 business days without one.
- The decision is about the product, not the single order — that is the whole point of the page.

**Before you decide**
- Acknowledge needs a comment and clears the product for everybody; anyone who can open the page can do it, and “show acknowledged” brings it back.

### Price revision
Every live listing judged three ways against the minimum profit: with no advertising, with the last 14 days’ advertising per unit, and with a flat £2.00 of advertising a unit (the reading the page opens on).

*Who: Management, Ops Head, Pricing — and a Team Lead, with every earning stripped · Figures from: One Engine read that judges every active listing at the price buyers actually paid · Checked 22 Dec 2026*

1. **Every active listing is judged at its real selling price** — Not the price on the listing — the price buyers actually paid, after discounts and promotions.
2. **Which of the three readings are you on?** — The page opens on Default ads. The three answer different questions and must never be mixed.
   - Neutral → no advertising in it at all — does the price itself earn enough?
   - With ads → the last 14 days’ advertising charged per unit
   - Default ads → a flat £2.00 of advertising charged on every unit — the reading a revision is decided from
3. **The supplier’s cost moves are tiered** — Under 10p · low 10p · moderate 20p · serious 30p · red 50p · critical £1. The tier decides what gets looked at first, not what happens to it.
4. **You give one of five verdicts** — Revise price, Keep, End listing, Done or Flag for management. Nothing on this page changes a price by itself.
5. **Revise and End listing become tasks** — Keep, Done and Flag are only recorded. Every verdict also settles that item’s open supplier alert, so the same problem is not reported twice.
6. **Whether to run advertising on it is a separate decision** — The neutral view answers only whether the price stands on its own. Running CPC on top of it is the owner’s call afterwards.

**The three readings, and why**
- Neutral — not a penny of advertising in the sum. If a listing cannot earn at its own price, no amount of advertising fixes it.
- With ads — the last 14 days of advertising divided across the units sold. This is what the listing really earns today.

**The cost-move tiers**
- Under 10p · low 10p · moderate 20p · serious 30p · red 50p · critical £1.
- A tier is a queue, not a verdict — a person still decides.

**Who sees what**
- Per-unit profit sits on every row for Management, Ops Head and Pricing. Only Management and the Ops Head get the decision buttons; everybody else can only flag a row for management.
- A Team Lead works the desk too — which listings to revise, what to list them at, what sold, which supplier costs moved — but the Engine strips every earning before it sends the page, and the profit columns and the calculator come off the screen rather than filling with dashes.

**Making the call on a row**
- Neutral negative → the price itself is wrong. Revise or end; advertising cannot save it.
- Neutral positive, with-ads negative → with CPC at £2 or more a unit the desk says Ads too high, an advertising decision. With CPC under £2 a unit it says Raise price.
- Cost moved into red or critical → check Supplier sourcing for a cheaper live supplier before revising the price.
- Locked by a sale event → eBay will refuse the revision; take it out of the event in Seller Hub first.
- Every verdict settles the item’s open supplier alert, so do not also clear that by hand.

**The cost-move tiers**
- Under 10p: Noise — listed, not queued.
- Low: 10p
- Moderate: 20p
- Serious: 30p
- Red: 50p
- Critical: £1

**The three readings, and why they exist**
- Neutral — not a penny of advertising in the sum. If a listing cannot earn at its own price, no amount of advertising fixes it.
- With ads — the last 14 days of advertising divided across the units sold. This is what the listing really earns today.
- Every listing is judged at the price buyers actually paid, after discounts and promotions — not the price on the listing.
- Whether to run CPC on it afterwards is a separate decision, and the owner’s.

**What a verdict does**
- Revise raises a task for the item’s lister (1 to 14 days, 2 by default). End listing raises a high-priority task for the Team Lead. Keep, Done and Flag are only recorded.
- It settles that item’s open supplier alert, so the same problem is not reported twice.
- A Team Lead works the desk with every earning stripped server-side — the profit columns and the calculator come off the screen rather than filling with dashes.

**Before you decide**
- The target is £1.50 a unit when the AliExpress cost is under £5, £2 from £5 to £10 and £3 above, or 15% of the price buyers paid, whichever is higher.

### Supplier sourcing
One item number, and everything we know about where it is bought: all three suppliers, today’s cost, every past order and what was paid, and each variation judged on its own.

*Who: Management, Ops Head, Pricing, Team Lead and the Order Processors · Figures from: The same Engine read the Price revision card uses · Checked 22 Dec 2026*

1. **You type an item number** — With no item number the page is the board instead — live listings with no supplier anywhere, 30p-and-over cost moves since yesterday, and accounts whose order book sends neither costs nor buying links.
2. **Its three suppliers come up with today’s cost** — Which one is the main supplier, how each is working, and the cost paid on every past order against the supplier it was bought from.
3. **A variation is never compared with another variation** — The owner’s rule: never set the 120cm light’s cost against the 80cm one. Each variation carries its own cost and its own verdict.
4. **The suggested new price is shown, and sent nowhere** — The automatic repricing runs in shadow: you see the price each variation would be set to. Nothing leaves the page.
5. **Is the listing inside a running sale event?** — eBay will refuse the revision while it is.
   - In a sale event → marked locked — a person takes it out in Seller Hub first
   - Free → the revision can be made
6. **The links keep themselves filled** — Links are re-read once a day, every 2 hours if in trouble; a hunt’s own product links are copied across within about 15 minutes of go-live.

**The rules**
- Three supplier links per selling listing, covering everything that sold in the last 28 days.
- Every variation on its own. Sizes and colours have different costs; a single average would be a lie.
- The auto-reprice is shadow only — shown, never sent.
- A listing in a running sale event is locked: eBay refuses the revision until somebody takes it out of the event in Seller Hub.

**The board, when you give no item number**
- Live listings with no supplier anywhere.
- Cost moves of 30p and over since yesterday. A cost that only flips between two variations is left out of the count; the tab lists every move.
- Accounts whose order book has sent no cost and no buying link in 14 days — the book is not connected.

**Who sees what**
- Opened to the order team (Order Processors and their Team Lead) in December — the Engine strips their earnings.
- Whether a supplier link is actually alive is answered by the office reader, not by the Engine: AliExpress keeps the page of a product that is gone, so a page that loads proves nothing.
- If AliExpress shows a robot check, the reader stops and waits for a person. We never route around it.

**Judging a supplier row**
- A page that loads proves nothing — AliExpress keeps the page of a product that is gone. The office reader is the only real test.
- Cost moved 30p+ since yesterday → it is counted on the board; from 50p it is red, from £1 critical, and worth revising the price.
- No supplier anywhere on a listing that sells → that is the worst case on the page; it is sorted by 30-day sales for that reason.
- An account sending no costs and no buying links for 14 days → its order book is not connected. A processor who is behind shows as costs behind instead.
- Alternatives are looked for only when a selling listing’s supplier is gone. The bar is 4.9 rating, 5,000 sold, 500 reviews and ships to the UK; they are shown on eBay Live Tracking → Supplier problems, not here.

**What the board shows without an item number**
- Live listings with no supplier anywhere.
- Cost moves of 30p and over since yesterday. A cost that only flips between two variations is left out of the count; the tab lists every move.
- Accounts whose order book has sent no cost and no buying link in 14 days — the book is not connected.

**The rules**
- Three slots: Three supplier links per selling listing, covering everything sold in the last 28 days.
- Variations: Never compared with each other — the 120cm light is not judged against the 80cm. Each carries its own cost and verdict.
- Auto-reprice: Shadow only: the price each variation would be set to is shown, and sent nowhere.
- Sale events: A listing inside a running sale event is marked locked — eBay refuses the revision until a person takes it out in Seller Hub.
- Who sees it: Management, Ops Head, Pricing, Team Lead and Order Processors — earnings stripped for the order team.
- Link filling: The watch runs every 15 minutes, but each link is re-read once a day (every 2 hours if it is in trouble). At :32 each hour known links are put on recent orders. A hunt’s own links are copied across every 15 minutes.

**Before you decide**
- Yaseen Bhai and Rabia Masood are left out of every figure on the board until the owner says otherwise.

### Product sourcing & profit
One listing, one screen, two questions: where do we buy it, and what does it earn.

*Who: Management, Ops Head, Pricing · Figures from: The same Engine read the Price revision card uses · Checked 22 Dec 2026*

1. **Somebody says an item number out loud** — This is the page you open. The number travels in the address, so a tab keeps its own listing and the link can be handed to a colleague.
2. **Where we buy it** — The suppliers, the costs, the order history.
3. **What it earns** — Per unit, by the profit law, for that listing alone.
4. **Profit per unit is on the page, so the roles are tight** — Management, Ops Head and Pricing. The server strips the earnings for anyone else it answers.

**Rules**
- Same answer as the Price revision item card — one read, two places, never two versions of the truth.
- The item number lives in the address (#productSourcing/<item id>), so links are shareable.

**What to settle before you leave the page**
- Is the main supplier still live, and at what cost today?
- What has the cost done across the past orders — drifting, or one jump?
- Does the listing still clear the profit floor at today’s cost?
- If not: cheaper supplier first, price revision second, end it third.

**What it answers**
- Where do we buy it: The suppliers, their costs, the order history.
- What does it earn: Per unit, by the profit law, for that listing alone.
- The address: #productSourcing/<item id> — so a tab keeps its own listing and the link can be handed to a colleague.
- Who may open it: Management, Ops Head and Pricing. The server also answers a Team Lead, with every earning removed.

**Worth knowing**
- It is the same single read as the Price revision item card — one read, two places, never two versions of the truth.
- This is the page you open when somebody says an item number out loud.

### Truth Check
The page that checks the other pages. The main figures are computed a second time, independently, and the two answers are put side by side. Anything not yet checked is counted under Unverified.

*Who: Management and Ops Head · Figures from: Two separate calculations of the same thing · Checked 22 Dec 2026*

1. **Path A: what the pages show** — The figure as every screen reads it.
2. **Path B: a separately written recompute** — The same figure worked out again by different code, so a shared mistake cannot agree with itself.
3. **Do they match?** — Counts must match exactly; profit and VAT must agree within 5p a day.
   - Match → the figure is evidence, not a claim
   - Differ → the gap is shown with both numbers — neither is quietly preferred
4. **Sync health sits beside it** — Whether each feed actually ran, so a matching pair of stale numbers cannot pass as healthy.

**Why it exists**
- A number that agrees with itself proves nothing. Two independent paths and a penny audit do.
- Open it when a figure is disputed — it answers with evidence rather than with another dashboard.

**What each result means**
- Both paths match: The figure can be quoted. It is evidence.
- Paths differ: Do not pick one. The gap itself is the finding — it has caught real faults before.
- Penny audit fails: The day book does not add up to what the pages show, or a row’s profit is not its order earning less its VAT. Stale means the day’s book has no rows yet.
- Sync health red: The numbers may agree and both be stale — which is why this sits on the same page.

**How the verification works**
- Path A: The figure as every page reads it.
- Path B: The same figure worked out again by separately written code.
- They match: The figure is evidence, not a claim.
- They differ: Both numbers are shown with the gap — neither is quietly preferred.
- The penny audit: Every night at 22:00 UTC, profit and VAT for each account’s days 2 to 7 back are re-added from the books; a gap of more than 5p fails.
- Sync health: Whether each feed actually ran — so two matching stale numbers cannot pass as healthy.

**When to open it**
- When a figure is disputed. It answers with evidence rather than with another dashboard.
- A number that agrees with itself proves nothing; two independent paths do.

### Staff & accounts
Who works here and what they may open, plus the eBay accounts and whether each is properly connected.

*Who: Management and Ops Head · Figures from: The staff register and the account connections · Checked 22 Dec 2026*

1. **A new person is approved, or added directly** — Their role and shift are set here. The role decides their pages, apart from any page given or removed by name.
2. **Somebody leaves: Remove** — Remove deactivates. It shows the offboarding checklist and then their open tasks. Nothing moves until you choose who takes them.
3. **Removed people keep their archive** — They are deactivated, never erased.
4. **Each eBay account shows its four links and its connection health** — Four out of four, or it tells you which one is down.

**Rules**
- Remove means deactivate, with the checklist and the handover — not delete.
- The role decides what a person can open, plus pages given or removed for them by name. The shift does not open pages.
- 4/4 means the portal can open that account’s four Google Sheets. It says nothing about the eBay connection — that is on Account health.

**Before you remove somebody**
- Remove deactivates and keeps the archive — nobody is erased.
- The handover moves their open work in one click; without it the tasks are orphaned where nobody sees them. In December this moved 23 tasks for one person and 58 listing revisions for another.
- Check the eBay accounts they held links for: connection health must still read 4/4 afterwards.

**The lifecycle**
- Approve or add: Role and shift are set here. The role decides what a person can open, plus any page added or taken away for them by name.
- Edit anyone: Role, shift, department.
- Remove: Deactivates at once — they cannot sign in from their next click. Handing over their open work is a separate step: you pick who takes it and press Move.
- Removed staff: Keep their archive. Nobody is erased.
- eBay accounts: Each with its four sheet links and 4/4 connection health — anything less names which one is down.

**Worth knowing**
- Offboarding has been used in anger: 23 open tasks moved in December when one person left, 58 listing revisions when another did.
- Every read this screen needs is fired in one tick, so the slow backend load is paid once rather than five times.

**Before you decide**
- Only a super admin can bring a removed person back or give someone the Management or Ops Head role.

### Staff performance
How each person is doing, daily and weekly: who came and when, who was absent and why, the manager’s own rubric, and what the portal itself recorded of their output.

*Who: Management, Ops Head and Team Leads · Figures from: The day log, the weekly review, and the portal’s own output figures · Checked 22 Dec 2026*

1. **The day log is pulled from the clock-ins and saved by hand** — Press Pull clock-ins, check the rows, then Save the day. A day nobody saves stays unlogged.
2. **Lateness, absence and sickness are recorded with their paper** — A sick note or a leave letter is attached to the day it belongs to — not kept in somebody’s messages.
3. **Once a week the rubric is answered** — Every answer is a click box with its points on it. The week’s attendance and the portal’s own output figures sit beside the rubric while you answer it.
4. **The score is worked out in three stated parts** — Rubric 50% (the manager’s judgement) · Attendance 25% (from the day log) · Output 25% (tasks on time, reports filed, hunts approved). Each part is shown separately as well as combined.
5. **A part is missing?** — It never drags anybody down.
   - Missing part → the weights re-balance over what is known
   - All three present → 50 / 25 / 25
6. **Files are for managers only** — A person’s score, trend, attendance record, documents, warnings and praise are open to Management, the Ops Head and Team Leads only.

**The score, 0 to 100**
- Rubric 50% — the manager’s judgement, answered as click boxes.
- Attendance 25% — straight out of the day log, not from memory.
- Output 25% — what the portal itself recorded: tasks finished on time, reports filed, hunts approved.
- A missing part never lowers a score; the weights re-balance over what is known.

**What the page holds**
- Day log — who came, when, how late, who was absent and why, with the document attached.
- Weekly review — the rubric, with the week’s attendance and output beside it.
- People — one file per person: score, trend, attendance, documents, warnings, praise.
- Records — the late register, the absence register, the documents, the warnings.
- Charts last, folded behind a click box, so the page opens on facts rather than graphs.

**Making a fair call**
- Read the three parts separately before the total — a strong rubric hiding poor attendance is a different conversation from the reverse.
- A missing part never lowers anybody: the weights re-balance over what is known, so a short week is not a bad week.
- Attendance comes from the day log, which comes from the clock-ins — not from anyone’s memory of who was late.
- Output is only what the portal recorded: tasks on time, reports filed, hunts approved. Work done outside the portal is invisible to it, and that is the manager’s job to weigh.

**The score, 0–100**
- Rubric: 50% — the manager’s judgement, answered as click boxes with their points shown.
- Attendance: 25% — straight out of the day log, not from memory.
- Output: 25% — what the portal itself recorded: tasks on time, reports filed, hunts approved.
- A missing part: Never lowers a score; the weights re-balance over what is known.
- Clock-ins: Come from the “Start office working” button.

**What the page holds**
- Day log — who came, when, how late, who was absent and why, with the sick note or leave letter attached to that day.
- Weekly review — the rubric, with the week’s attendance and the portal’s output figures beside it.
- People — one file per person: score, trend, attendance, documents, warnings, praise.
- Records — the late register, the absence register, the documents, the warnings.
- Charts last, folded behind a click box, so the page opens on facts rather than graphs.
- Every answer is a click box, never a dropdown. Staff cannot open this page. A Team Lead can, and his own file is in the list.

**Before you decide**
- Attendance points: on time 100, late up to 15 minutes 75, up to 30 minutes 50, later 25, half day 50, uninformed absence 0. Informed, sick and leave days are not scored.
- Only Management and the Team Lead can save a weekly review; the Ops Head can read but not save.

### Alerts centre
Every letter the system has written — what broke, on which day, with the numbers — and who has dealt with it.

*Who: Management, Ops Head, Team Lead and CS; the Advertising Manager sees advertising alerts only · Figures from: The alerts workbook (up to 5 minutes old) and the portal’s own letters. Opened from Management desk → Alerts · Checked 22 Dec 2026*

1. **A check fails and writes a letter** — Many come from the nightly battery at 02:10 UK (03:10 in summer); the rest from the hourly watches — an order unprocessed too long, an account gone quiet, a backup that did not land.
2. **The letter keeps its own words** — CRITICAL, WARNING, REMINDER, INFO, ALARM are printed exactly as the workbook wrote them. A severity nobody has seen before still appears as itself rather than being forced into a known one.
3. **You act on it — and only then resolve it** — Mark all handled exists for a flood of the same letter, not for tidying the screen.
4. **Resolved, but still on the screen?** — That is deliberate.
   - The agent has not rebuilt it yet → it stays, marked as pending, rather than vanishing under you
   - Rebuilt → it leaves the board
5. **Only the status decides what is on the board** — A resolved date is printed as information and is never read as a state — rows carry one while still active, and believing it would hide live problems.

**Rules of the board**
- The severity words are the workbook’s own and are never rewritten into portal language.
- Status alone decides what appears. The resolved date is information, not a state.
- The portal cannot write the alerts tab directly — resolving sets the status on the readable copy and records who did it.
- A row you have resolved stays on screen marked pending until the agent rebuilds, so nothing disappears under the person who just clicked it.

**The KPI cards beside it**
- Every card drawn is one the server sent — not a single metric name is written into the page, so a new metric appears by itself.
- Rates arrive as the workbook stores them and are shown as percentages; money is rounded once, at the end.

**Where the letters come from**
- The nightly battery (02:10 UK, 03:10 in summer): books against orders, the 0.8 profit law, stuck syncs, dead account feeds, ads against eBay’s official report, fee sanity, duplicates, future-dated rows, zero-priced listings.
- The hourly watches: unprocessed orders past one working day, dark accounts, late deliveries, stock, standards, a missing backup past 26 hours.

**Triage, in order**
- CRITICAL first — something is broken now, and the letter names the day and the numbers.
- Then look for a repeat: the same letter three nights running is a failing job, not three incidents.
- Act, then resolve. Resolving without acting hides it from everybody.
- A row that comes back marked pending is normal — the agent has not rebuilt yet.
- If the board is suspiciously empty, check sync health: no letters can also mean no checks ran.

**The words, exactly as the workbook writes them**
- CRITICAL: Red. Something is broken now.
- WARNING: Orange.
- REMINDER: A clock has run out.
- INFO: Blue — for the record.
- ALARM: The §8.7 row type.
- An unknown severity: Still renders as itself — the server’s own rank decides the dot, so nothing is forced into a word we already knew.

**Rules that catch people out**
- Status alone decides what is on the board. The resolved date is printed as information and is never read as a state — rows carry one while still active.
- The portal cannot write the alerts tab directly; resolving sets the status on the readable copy and records who did it.
- A row you have resolved stays on screen, marked pending, until the agent rebuilds — it never vanishes under the person who just clicked it.
- Every KPI card is one the server sent; not a single metric name is written into the page, so a new metric appears by itself.
- Rates arrive as the workbook stores them and are shown as percentages; money is rounded once, at the end.

**Before you decide**
- Pricing and advertising letters should be handled within 2 hours, everything else within 6; the overdue ones go to Management in one digest a day.
- Between 10:00 and 23:00 UK, an account with no order for over an hour rings as sleeping.

### Listing revisions
The revision agent’s track record: every listing it was given, what it did and when, and why not when it did nothing.

*Who: Management and Ops Head · Figures from: The agent’s own record (two tables it writes through the sync key) and the PPC rules’ hand-over record · Checked 24 Dec 2026*

1. **A list is given, or a new listing falls due** — The owner sends item ids to the revision agent, or the portal hands a new listing over at launch, 72 hours or 7 days.
2. **It is written down at once** — The list and every listing on it are on the page as Waiting before any work starts.
3. **The agent does the work** — Research, the proposal, the owner’s go, the revision on eBay, and the campaign work that goes with it.
4. **Was the listing changed?** — Each listing ends in one of two states, never left blank.
   - Changed → Revised, with the time, the title before and after, and the campaign
   - Not changed → Not revised, with the reason
5. **You read the record** — Today, yesterday and the month at the top; each list with its listings; each listing with its first and second revision.

**The rules**
- Nothing is dropped from a list quietly. A listing given and not revised stays on the page with its reason.
- The page only reads. It sends nothing to eBay and changes no ad, no campaign and no rule.
- Only the revision agent writes the record, through the sync key. Nobody edits it on the page.
- A revised title rests for 30 days; the page shows the day each one comes free.

**Where it is**
- Advertising portal: under Management.
- Main portal: in the pinned pages of the management accounts.

**The two parts**
- Old listing revisions: The lists the owner gives the revision agent. The agent writes each list down when it is given, and each listing again with what was done and when, or with the reason it was not revised.
- New listing revisions: The portal’s own hand-overs of a new listing: its keyword campaign at launch, the first revision at 72 hours, the second at 7 days. Read from the PPC rules’ own record; this page never writes it.
- One listing, both parts: The find box takes an item id and shows every time the listing was given and every revision of it, whichever part it came by.

**What each word means**
- Given: The listing was on a list the owner sent, or the portal handed it over.
- Revised: eBay took a revision of the title, the description or both. The time is the time eBay took it.
- Not revised: It was given and nothing was changed. The reason is always written, as Kind: the detail.
- Waiting: Given, not started yet.
- Handed back, listing unchanged: New listings only: the agent handed the listing back to the rules without changing it, and said why. It is not counted as a revision.
- Closed, no revision: New listings only: the listing ended, or the rules moved it on, before a revision.
- First, second revision: Every revision of one listing in order of time, from the lists and from the 72-hour and 7-day hand-overs together.
- One row: One listing on one list. Two sends to the same listing inside one list are one row, and the row says so.
- New campaign, Same campaign: New campaign: the listing was moved into a keyword (SQR) campaign of its own, and its old ads were taken out. Same campaign: it was kept where it was.
- Title rests until: A changed title is left alone for 30 days from the day of the revision.
- Review due: About 14 days after a revision the agent looks at the listing again. The page shows the day; whether the review was carried out is not on record here.
- Time not recorded: A list run before 24 December 2026: the day it was given is known, the time is not, so no given-to-revised time is worked out for it.

**The clock**
- Today, yesterday, this month: UK days. Times on the page are UK time.
- A working day: Monday to Saturday. The monthly average does not count Sundays.
- Refresh: The page reads again every 5 minutes, and at once when Refresh is pressed.
- The agent’s record: Written when a list is given and again when its work is finished, so a list given a minute ago is already on the page.

**If a figure looks wrong**
- A list shows fewer listings on record than were given: the same item id was in the list twice, or the agent has not written every row yet. The list’s own row shows both numbers.
- Orders before and after a revision are a count and never a cause: price, season, stock and advertising moved in the same days.
- A revision missing from the latest 200 is under its list, under its day in the chart, or under its item id in the find box.
- Campaigns built, on the new-listing part, counts the keyword campaigns built at launch and those built at a 72-hour or 7-day hand-over; the tile says each apart.
- A list older than 24 December 2026 was written from the agent’s own log after the fact. Where the log does not say what was given and not done, the list says so.

## Advertising

### Advertising overview
The front door of the advertising tool: what the money did today and over the window you pick.

*Who: Management, Ops Head, Advertising Manager · Figures from: The intraday ad snapshot and eBay’s own ad reports · Checked 22 Dec 2026*

1. **You pick the window and the account** — Six tiles answer for exactly that window.
2. **The status line says how fresh it is** — Nine tiles for today, then today account by account.
3. **Today is split into four parts of the day** — Night 00–06, Morning 06–12, Afternoon 12–17, Evening 17–24 — the same four everywhere in the tool.
4. **One hourly chart** — Money spent beside orders received, per UK hour. Spend is the orange bar, orders the green one.
5. **Nothing here is ever sent to eBay** — And no account profit total appears here. The spend-against-earning chart is order earning less ad spend, not the full profit.

**What this page is**
- The merge of the two old screens: What to do today and Today at a glance.
- Every block is a shared function, so a tile cannot read one way here and another way elsewhere — there is only one of it.
- The listings table has its own page; day-by-day, budgets and weekdays are off this one. The account-to-account table (spend, ad revenue, ROAS) is the last block on the page.

**Reading it**
- Spend bar — orange, and the only colour used for a loss. Orders bar — green.
- The four parts of the day are fixed: Night 00–06 · Morning 06–12 · Afternoon 12–17 · Evening 17–24.
- The last block always tells you how up to date the rest is.

**What to read here before acting anywhere else**
- Spend against orders by hour — the shape tells you whether the money is landing in the hours that sell.
- The four parts of the day: money going out in Night 00–06 with no orders is the clearest waste there is.
- The freshness line at the bottom: if the snapshot is stale, nothing above it is worth a decision.
- Then go to Ads command centre to act — nothing on this page is ever sent to eBay.

**The four parts of the day**
- Night: 00–06
- Morning: 06–12
- Afternoon: 12–17
- Evening: 17–24

**Rules of this page**
- It is the merge of the two old screens — What to do today and Today at a glance.
- Every block is a shared function, so a tile cannot read one way here and another way elsewhere — there is only one of it.
- No account profit total appears here. One chart does set ad spend against the order earning of the advertised sales over the last 14 days; that difference is not the full profit.
- Nothing here is ever sent to eBay.
- Spend is the orange bar, orders the green one; the last block always says how fresh the rest is.

### Ads command centre
Where the advertising is actually watched and acted on: what every account and every listing is spending today, and what is wasting money.

*Who: Advertising Manager, Management, Ops Head, Team Lead · Figures from: The intraday snapshot, read every 5 minutes in peak hours and every 15 outside · Checked 22 Dec 2026*

1. **The sampler takes its readings** — It is offered a turn every 2 minutes. Inside peak hours a listing is read every 5 minutes, outside them every 15.
2. **The waste alarm sorts the board** — A listing that has spent £3 or more today with no sale credited to the ad goes to the top of the table, in red. That is the owner’s rule and nothing outranks it.
3. **Is a rule switched on for this?** — Each of the seventeen advertising rules has its own switch. All were turned ON on 21 December 2026. A rule sends to eBay only for an account whose own live switch is on; for the others it only writes down what it would have sent.
   - Switch on → the rule may pause an ad by itself
   - Switch off → the page only shows it — a person decides
4. **You act on the row** — Open its Product history here. To hold it, change its hours or campaign, or blacklist it from CPC, go to the Peak time pages. A went-negative listing is acknowledged here, with a comment.
5. **Pause only — never end** — The portal never ends, removes or archives a cost-per-click ad and never ends a campaign. “Stopped” means paused, nothing else: an ended ad’s figures can no longer be read back from eBay.

**The standing law**
- Pause only. A CPC ad is paused, never ended, removed or archived; a campaign is never ended.
- Pay-per-sale memberships (General / General Dynamic) may be added and removed — they cost nothing unless the item sells.
- A person’s decision stands. No rule ever turns an ad back on that somebody turned off by hand.

**What you see**
- Combined tiles → one card per account → the per-item board, in eBay’s own vocabulary.
- Waste rows first and red: £3+ spent today, no sale credited to the ad.
- Went-negative signals for the day sit on the page and can be acknowledged with a note.
- A Team Lead sees this page in full, earnings included (owner, 21 November).

**Working the board**
- Red waste rows first — £3+ today with no order. That is the owner’s rule and it outranks everything else on the page.
- Before pausing, open the listing’s Product history: a listing with a dead supplier should be fixed, not just silenced.
- ROAS 5 protects only a new listing from its revision. The £2 brake and the £5 stage still apply to it.
- Pausing is reversible; ending is not possible here by design, because an ended ad’s figures can never be read back.
- All seventeen rules were switched on on 21 December 2026, so an ad may already have been stopped before you look. Read Ads stopped by the system today first. Where a rule is off, the decision is yours.

**Fleet reference points, December 2026**
- Breakeven ROAS: About 3.
- Fleet ROAS: 3.66 over October; 2.9–3.4 in mid-December.
- Cost per click: £0.14–£0.16, steady.
- Loss-making spend: 146 listings carried 30% of all spend in the October audit.
- Paused ads inside running campaigns: 646 against 1,674 active, fleet-wide, on 21 December.

**Numbers that decide the board**
- The waste line: £3 or more spent today with no sale credited to the ad — those rows lead the table, in red. The listing may still have sold without the ad, so check its orders.
- Readings in peak hours: A listing is read every 5 minutes.
- Readings outside them: Every 15 minutes.
- The sampler’s slot: It is offered a turn every 2 minutes. The advertising rules run in a separate slot and judge each new reading once.
- Quiet hours: 22:00–06:00 — the PPC rules stop or resume nothing by performance inside them. The 21:59 night pause, the 06:01 restore and the peak-hours switch still act.
- Daily send cap: 2,000 changes per account per day for the PPC rules, and a separate 600 for the peak-hours switch.

**The standing law**
- Pause only. A CPC ad is never ended, removed or archived, and a campaign is never ended — an ended ad’s figures can no longer be read back from eBay.
- Pay-per-sale memberships (General / General Dynamic) may be added and removed: they cost nothing unless the item sells.
- A person’s decision stands. No rule turns on an ad that somebody turned off by hand.
- A Team Lead sees this page in full, ad revenue, ROAS and item profit included — the owner opened it on 21 November. Earnings stay hidden from the role elsewhere.

**Before you decide**
- Every night at 22:11 UK the Changes report lists every action the rules took that day, item by item, with a PDF; today so far can be opened at any time.

### The 17 advertising rules
The owner’s own advertising rulebook, built into the Engine on 20 December 2026. Every rule has its own switch. All were turned on on 21 December 2026.

*Who: Only Management and the Ops Head turn the switches · Figures from: The figures are printed from the Engine, never typed on a page · Checked 22 Dec 2026*

1. **A listing goes live** — Its day 1 starts at 06:00 the next morning, UK time.
2. **Rule 1 · it gets its own campaign at £3 a day** — One campaign for one new listing.
3. **Rule 3 · £5 to spend before the first revision** — If the £5 goes with no order the ad is paused, marked “Waiting for revision”. With an order it runs on to its revision date.
4. **Rule 2 · the £2 brake** — Inside a session, £2 spent with nothing sold stops the ad. After an order the £2 is counted again from that order.
   - Sold → the count restarts from the sale
   - Nothing sold → paused for that session
5. **Rule 4 · after 72 hours, the first revision** — The listing is handed to the revision agent and its ad is paused until the agent hands it back. Rule 5: the same after 7 days, when the agent also makes an SQR campaign.
6. **Rules 9 to 13 · the all-day life** — An all-day item under 3.5 ROAS on both the 3-day and the 7-day window stops for the day at £3 with no order and moves to the mornings. Three mornings above ROAS 3 pass the test; under that it leaves CPC. A pass earns 48 hours all day on the £2 brake. A listing stopped three days running without an order also leaves CPC.
7. **Rule 16 · 21:59 the night pause** — The state of everything is stored, then every all-day listing under ROAS 4 is paused for the night.
8. **Rule 17 · 06:01 everything back as it was** — What the night paused is put back, except a listing held off by hand, blacklisted from CPC, or held by another rule.
9. **Rule 7 · ROAS 5 skips the revision** — A new listing at ROAS 5 or more in its own campaign is not sent for that revision. The £2 brake and the £5 stage still apply.

**Every rule, by its number**
- 1 — one campaign for each new listing, £3 a day.
- 2 — the £2 brake in the morning, counted again from the last order.
- 3 — £5 with no order: paused, Waiting for revision.
- 4 — first revision after 72 hours, handed to the revision agent.
- 5 — second revision after 7 days; the revision agent makes the SQR campaign.
- 6 — out after the last £5.
- 7 — a new listing at ROAS 5 skips its revision; other rules still apply.
- 9 — the £3 rule on all-day items (3-day and 7-day ROAS both under 3.5).
- 10 — back through the morning: three mornings and the morning test.
- 11 — the transition: 48 hours all day on the £2 brake.
- 12 — evening peak on the £2 brake, each session counted by itself.
- 13 — stopped three days running with no order: off the list and out of CPC.
- 14 — out of CPC: paused, then into General Dynamic or General at 10%.
- 15 — gaps and doubles, checked every hour.
- 16 — 21:59: state stored, all-day under ROAS 4 paused.
- 17 — 06:01: the night’s pauses put back, except listings a person or another rule holds off.
- Readings — every 5 minutes inside peak hours, sparing outside.

**The figures — all of them**
- Brake £2 · stage £5 · all-day stop £3 with no order · own campaign £3 a day.
- All-day ROAS floor 3.5 · a new listing skips its revision at ROAS 5 · night pause under ROAS 4.
- Morning test: ROAS above 3 over 3 mornings.
- Transition 48 hours · first revision 72 hours · second revision 7 days · three days running 3.
- ROAS windows: 3 days and 7 days. General bid 10%. Price split £15.
- Morning hours 09–13 · evening hours 17–22 · the day starts at 06:00.
- Night pause 21:59 · restore 06:01 · quiet hours 22–06 (a rule may not stop or resume inside them; the night pause, the dawn restore and the peak-hours switch are exempt).
- Readings every 5 minutes in peak, 15 outside. At most 2,000 changes sent per account per day.

**How a switch behaves**
- All were switched on on 21 December 2026. Management or the Ops Head changes them on the Live apply page. Switching off stops new decisions; it undoes nothing.
- A dry run can say what a rule would have done on a past day. It has no button in the portal: ask for it.
- Every stop, revision, fresh £5 and move is written on the Ads command centre and under that listing’s Product history. Pauses and resumes can be undone by Management or the Ops Head within 7 days.

**Before turning a switch on**
- Ask for a dry run of a past day first; there is no button for it in the portal. The 19 December run would have paused 340 of 1,038 all-day listings overnight.
- All seventeen were switched on together on 21 December 2026, so use the nightly Changes report on the Ads command centre to see what each rule did. From here, change one switch at a time and leave it a day.
- Every action is written down. A pause or resume sent to eBay can be undone by Management or the Ops Head, within 7 days, on the Live apply page. Pay-per-sale adds and removals have no undo button, and switching a rule off does not undo what it already sent.
- No rule will ever touch an ad a person turned off by hand. Inside 22:00–06:00 no rule stops or resumes an ad by performance; the night pause, the dawn restore and the hourly gaps-and-doubles check do run.
- A listing handed over for revision stays paused until the revision agent hands it back. On 21 December 43 were handed over and the agent was not connected yet, so check that queue.

**Every figure the rules run on**
- The brake: £2 inside a session with nothing sold — counted again from the last order.
- The stage: £5 with no order sends the listing to its next revision early. With an order it runs on to its revision date. Each revision gives a fresh £5.
- All-day £3 stop: £3 today with no order, and only if ROAS is under 3.5 on both the last 3 and the last 7 days. A listing that sold today is not capped.
- Own campaign: £3 a day for a new listing.
- All-day ROAS floor: 3.5 — and only when both the 3-day and 7-day windows are under it.
- Skips its revision: A new listing at ROAS 5 or more in its own campaign. It is not exempt from the other rules.
- Night pause: All-day listings under ROAS 4.
- Morning test: ROAS above 3 over 3 mornings. Exactly 3 fails, and a fail means out of CPC.
- Transition: 48 hours all day on the £2 brake.
- First revision: 72 hours. Second revision: 7 days. Both are counted from 06:00 the morning after go-live. The revision agent makes the SQR campaign; the portal only records it.
- Three days running: 3.
- Hours: Morning 09–13 · evening 17–22 · the day starts at 06:00.
- Night pause / restore: 21:59 state stored · 06:01 put back, except a listing held off by hand, blacklisted from CPC, or held by another rule.
- Quiet hours: 22:00–06:00 — the night pause, the dawn restore and the peak-hours switch are exempt.
- General bid: 10% · price split £15 · send cap 2,000 per account per day.

**How a switch behaves**
- All seventeen have been on since 21 December 2026. Management or the Ops Head switches them on the Live apply page of the advertising portal.
- A dry run can replay a whole past day without touching eBay. It has no button in the portal: ask for it.
- Every stop, revision, fresh £5 and move is written on the Ads command centre and under that listing’s Product history. Only pauses and resumes can be undone, by Management or the Ops Head, within 7 days.
- Day 1 of a listing starts at 06:00 the morning after go-live.

**What the dry run of 19 December showed**
- 1 morning £2 stop · 0 evening stops · 2 all-day £3 stops · 87 new items taken in.
- The night rule would have paused 340 of 1,038 all-day listings under ROAS 4.
- The hourly gap-and-double check found 5 gaps and 563 doubles.

**Before you decide**
- Each account has its own live switch. A rule that is on sends nothing for an account whose switch is off; it only records “would send”. On 22 December all were on except Rabia Masood.
- Yaseen Bhai and Rabia Masood are hand-worked: they get no new-listing campaign and the hourly gaps-and-doubles check leaves them alone.

### Advertising signals
The loud ones. What the advertising feed wants somebody to look at today, pinned until a person acknowledges it.

*Who: Advertising Manager, Management, Ops Head, Team Lead · Figures from: The signals feed · Checked 22 Dec 2026*

1. **A signal is raised** — Something moved far enough to be worth a person’s eyes.
2. **It waits on this page** — Not yet acknowledged ones first. The page refreshes every 5 minutes; signals are no longer pinned on the home screen.
3. **You acknowledge it** — A comment is required. It clears for you only; after 4 days it drops off for everybody.
4. **Money is shown only to roles cleared for money** — The server decides that before the card is sent; a lister gets the same card with counts and reasons and no money at all, laid out so the rows are absent rather than empty.

**Rules**
- A signal stays until that person acknowledges it, or until it is more than 4 days old — then it drops off even if nobody looked.
- Where the item number is unknown the signal carries the listing’s title instead — and it is shown as a title, never dressed up as a number.

**Acting on one**
- A signal is a prompt, not a verdict — open the listing before you pause anything.
- Acknowledging clears it for you only; a colleague still has theirs.
- Went-negative signals for the day can be acknowledged with a note, which is what the next person reads.

**How a signal behaves**
- Where it sits: On this page and on CS signals. They are no longer pinned on the home screen.
- How it leaves: When that person acknowledges it with a comment, or by itself once it is more than 4 days old.
- Money rows: Served only to profit-cleared roles; a lister gets the same card with counts and reasons and no money keys at all.
- An unknown item: The signal carries the listing’s title instead of a number — and is shown as a title, never dressed up as one.

### Activated and stopped
What was started and what was stopped on a given UK day, side by side.

*Who: Advertising, Management, Ops Head · Figures from: The change log, read against eBay · Checked 22 Dec 2026*

1. **The day is read twice from the same figures** — Started and stopped are two readings of one set of actions, so the two halves can never disagree with each other.
2. **You open today and the day before** — The 14-day strip and the date box open any other day — and the day before it always comes with it.
3. **Each change says who made it** — What the tool did, and what was simply seen on eBay. The sync cannot know who changed something on eBay by hand, so it never guesses — it says which of the two it is, on the page.
4. **Read-only** — Nothing here is ever sent to eBay, and no profit above item level appears — this page deals in stops, starts, spend, units and hours.

**Rules**
- Started and stopped are one calculation shown twice.
- Every row says whether the change was ours or seen on eBay.
- Loss is the only thing drawn in the loss colour; nothing else borrows it.

**What to look for**
- A stop you did not make, marked seen on eBay → somebody changed it in Seller Hub; the sync cannot say who.
- A start and a stop on the same listing the same day → a rule and a person fighting, or two people.
- Nothing at all on a busy day → the sender may be off for that account; check live apply.

**Rules of the page**
- One calculation, shown twice: Started and stopped are two readings of the same actions, so the halves cannot disagree.
- Which days: Today and the day before; the 14-day strip or the date box opens any other day — and the day before always comes with it.
- Who made the change: Every row says whether the tool made it or it was seen on eBay. The sync cannot know who changed something by hand, so it never guesses.
- Read-only: Nothing here is ever sent to eBay.
- No profit: Above item level — this page deals in stops, starts, spend, units and hours.

### Peak time listings
Listings that sell mostly in one part of the day, and the peak list — part hand-kept, part filled by the new-listing rule — which the system switches on and off at those hours.

*Who: Advertising, Management, Ops Head · Figures from: The hourly sales pattern and the team’s own list · Checked 22 Dec 2026*

1. **System suggested** — Every advertised listing whose units land mostly in one part of the day, with the money it spends outside that part. The thresholds are printed from the live settings, never typed into the page.
2. **The team keeps the peak list** — Management, the Ops Head and the Advertising Manager can add or remove; new listings join it automatically. The hours switch acts on this list, not on the suggestions.
3. **At the start of the hours the ad goes active; at the end it is paused** — The hours are picked from boxes, never typed, and the page shows the exact text it will send.
4. **Is live apply on for that account?** — Switching an ad is a write to eBay, so it goes through the one sanctioned path there is.
   - On → the change is sent
   - Off → nothing is sent — it is written down as what WOULD have been sent, and the row says so
5. **You can name the campaign the hours switch** — The picker offers only the running pay-per-click campaigns that listing actually has an ad in, read from the Engine, so it cannot offer one the save would refuse. Left alone, it means every one of them.

**The three views**
- Morning, Evening and All day are three pages. All day is not a list you keep: it is every CPC listing on neither Morning nor Evening.
- Morning hours 09–13, evening hours 17–22 — the same hours the advertising rules use.

**Rules**
- The hours switch acts only on the peak list; suggestions are suggestions. The advertising rules also act on all-day listings.
- Every row says in plain words whether it was sent or only recorded.
- Hours are picked, not typed, and the page shows the exact text it will send.

**Judging a peak candidate**
- Look at the money it spends outside its own hours — that is the whole saving.
- A listing that sells across the day is not a peak listing, however strong its best hour looks.
- Putting it on the peak list with hours is what makes it real: suggestions are never acted on.
- With live apply off, the row records what would have been sent — useful for a week’s evidence before switching on.

**How the switching works**
- System suggested: Every advertised listing whose units land mostly in one part of the day, with the money it spends outside that part.
- Management’s list: The list the hours switch acts on. The team adds and removes by hand, and every new listing joins by itself at 09–13 the night after it goes live (not on Yaseen Bhai or Rabia Masood).
- At the start of the hours: The ad goes ACTIVE. At the end it goes PAUSED.
- Live apply on: The change is sent to eBay.
- Live apply off: Nothing is sent — it is recorded as what would have been sent, and the row says so in plain words.
- The hours: Picked from boxes, never typed; the page shows the exact text it will send.
- The campaign: You may name which campaign the hours switch — the picker offers only the running CPC campaigns that listing has an ad in. Left alone it means all of them.
- Thresholds: Printed from the live settings the answer carries, never typed into the page.

**The three views**
- Three separate pages: Morning 09–13, Evening 17–22, and All day — the CPC listings on neither list. The old Peak time listings page now opens Morning.

**Before you decide**
- The advertising rules pause a morning or evening listing for that session once £2 has gone since its last order; an all-day one at £3 with no order today when its 3-day and 7-day ROAS are both under 3.5.
- A listing stopped on three days goes to the Rerun box, and only Management can let it run again, from the next day.

### Marketing
Every sale event on every account, and whether the rule that every single item is in a sale is actually being kept.

*Who: Management, Ops Head, Advertising · Figures from: eBay’s own promotions · Checked 22 Dec 2026*

1. **Every sale event is listed** — Name, dates, status, discount and how many listings are in it.
2. **Is every item covered?** — The house rule is a sale on every single item.
   - Covered → shown as covered
   - Not in any running event → listed if no revision was seen in the last 14 days; otherwise only counted as blocked
3. **The 14-day-eligible list** — Listings in no running event and past the 14-day revision rule: add these now.
4. **Ending soon is warned** — An event ending unnoticed quietly takes the discount off everything in it.

**Rules**
- A listing in a running sale event cannot be revised — eBay refuses until it is taken out in Seller Hub. That is why Supplier sourcing marks those listings locked.
- Coverage of the every-item rule is shown as a number, not an opinion.

**The trade-off to weigh**
- A sale event lifts conversion but locks the listing: no revision until it is taken out in Seller Hub.
- An event ending unnoticed removes the discount from everything in it at once — which looks exactly like a sudden sales drop.
- Coverage of the every-item rule is the number to judge: a partial sale is a partial result.
- Amna ran a markdown sale 18–31 December and still fell — so a sale is not a cure for a delivery-estimate problem.

**What it tracks**
- Every sale event: Name, dates, status, discount and how many listings are in it — on every account.
- Coverage: How far the house rule of a sale on every single item is actually kept, as a number.
- 14-day eligible: Listings in no running event whose price or title has not been seen to change for 14 days — they can be added now.
- Ending soon: Warned — an event ending unnoticed quietly takes the discount off everything in it.

**The knock-on**
- A listing in a running sale event cannot be revised — eBay refuses until it is taken out in Seller Hub. That is why Supplier sourcing marks those listings locked.

**Before you decide**
- A red box lists every listing whose sale discount takes its profit under £1; Ending soon means within 2 days.

### Traffic
eBay’s own traffic figures for each account: how often we were shown, how often we were clicked, and how much of that turned into a sale.

*Who: Management, Ops Head, Team Lead, Advertising Manager · Figures from: eBay Analytics API — the Traffic Report · Checked 22 Dec 2026*

1. **Every 5 minutes: a turn for the live sampler** — trafficNow reads eBay’s running daily total and the last 90 days. eBay’s daily allowance decides how many turns are used, so one account is read about every couple of hours.
2. **Every hour at :20: the quota is worked out** — How many reads each account may take is decided from the quota eBay itself states, and the accounts are spread across the ticks — so a tick is one or two calls, not eight.
3. **Once a day, about 08:00 UK: the per-listing table** — trafficSync reads each account’s listings for the last 7 and the last 30 days, the top 300 by impressions.
4. **Is today complete?** — No — eBay never gives a finished figure for the day it is still counting.
   - Today’s bar → drawn faded with a dashed edge
   - Closed days → eBay’s final numbers
5. **You read it** — Pick an account and a window (7 or 30 days, or your own dates). Impressions in red and views in green stand side by side, with the hour bars under them.

**What the numbers mean**
- Impressions — how many times a listing of ours appeared in front of a buyer.
- Views — how many of those turned into somebody opening the listing. Views ÷ impressions is the click-through.
- Sold / conversion — how many of those views turned into an order.

**Rules of this page**
- The day eBay is still counting keeps its colour but is faded with a dashed edge — never compare it with a closed day.
- The five-minute slot only offers a turn; the cadence comes from eBay’s stated quota, so a quota that rises speeds the page up on its own.
- Nothing on this page is sent to eBay. It only reads.

**Judging a drop**
- Impressions flat, views down → eBay is still showing us; buyers stopped clicking. Look at the price, the photo and the delivery estimate — this is what happened on 15 December when the estimate crossed Christmas.
- Impressions down → eBay stopped showing us. Look at ads paused, listings ended, and account standards.
- Views flat, orders down → the listing is being read and refused: price, postage or dispatch time.
- Never judge any of this on today’s faded bar — it is a part-day.

**Known fleet numbers**
- Fleet click-through: Around 0.27–0.32% on CPC ads; it broke from 0.32% to 0.27% on 15 December 2026.
- A healthy account: 18,000–25,000 listing views a week.
- A dark account: ABRT showed 165 views in a week while dark.

**The clock behind it**
- Every 5 minutes a turn is offered: eBay allows about 100 of these reads a day for all accounts together, so each account is really read only every couple of hours. Look at the time stamp before you judge today.
- Its slot: It runs at :04, :09, :14…, after the parcel-tracking read and before the page warm-up.
- Every hour at :20: The quota is worked out from what eBay itself states, and the accounts are spread across the ticks.
- Once a day, about 08:00 UK: The per-listing table (7 and 30 days) is refreshed. Closed days are corrected by the live sampler itself, which re-reads the last 90 days each time.

**Reading the numbers honestly**
- Impressions = how often a listing was put in front of a buyer. Views = how often somebody opened it. Views ÷ impressions is the click-through.
- Today is never a finished figure — it is drawn faded with a dashed edge, and must not be set against a closed day.
- A rise in eBay’s stated quota speeds this page up on its own, because the cadence is read from the quota rather than hard-coded.
- Nothing on this page is ever sent to eBay.

### Live listings (advertising)
Every active listing split four ways by how it is advertised, for the whole fleet and account by account.

*Who: Advertising Manager, Management, Ops Head, Team Lead · Figures from: eBay campaign state, read by the Engine · Checked 22 Dec 2026*

1. **Four tiles that add up to every active listing** — Cost-per-click only · pay-per-sale only · both · no campaign. The rule that they must add up exactly is printed on the page.
2. **To pause an ad, open Where each listing advertises** — This page only reads. Ads are paused, never ended — the standing advertising law.
3. **Listings in no campaign are named** — The first 100, with their account.

**Rules**
- The four tiles partition every active listing exactly — if they stop adding up, the page is wrong and says so.
- Live means a running campaign, an active listing and an ad that is not paused.

**What the four tiles tell you**
- No campaign on a listing that sells → free money left on the table; Potential CPC exists for exactly this.
- Both → check it is intended; paying twice for the same click is the usual cause of a bad ROAS.
- A listing in more than one running campaign is a real fault. This page counts CPC and General together under Both; it does not list the listings.
- If the four stop adding up to every active listing, the page is wrong and says so — trust the warning, not the tiles.

**The four tiles that must add up**
- CPC only: Cost-per-click campaign, no pay-per-sale membership.
- General only: Pay-per-sale only.
- Both: In both kinds at once.
- No campaign: Not live in any running campaign. A listing whose ad or campaign is only paused counts here too. The first 100 are named.
- The invariant: The four partition every active listing exactly — and the rule is printed on the page, so if they stop adding up the page says so.

**What this page does not do**
- Nothing can be paused from this page; pause an ad from Where each listing advertises. Paused, never ended.
- The Wrong advertising page was retired on 7 December.
- The split is checked again every 15 minutes on Truth Check.

### CPC research
Where a lister works out the keywords for a listing. Off the sidebar since 3 September: the keyword flow now runs through the CPC Keyword Decision Engine.

*Who: Listers and the Listing Manager research; the Advertising Manager or Management decides · Figures from: The research workspace and the approval queue · Checked 22 Dec 2026*

1. **The lister does the keyword research** — In their own workspace, with the competitor list beside them.
2. **They submit it** — It goes to Keyword approvals, and the Advertising Manager is told.
3. **Approved?** — 
   - Approved → the task is complete; the campaign is switched to CPC by hand next
   - Returned → with the reason, to be done again
4. **There are only two task lists in the whole system** — My tasks and Pending approvals. This page feeds them; it does not invent a third.

**Rules**
- Keyword research is approved before it is used, never after.
- A return always carries its reason.

**Judging keyword research**
- Does it match what the competitor list actually shows, or what the lister hoped?
- Returning it with the reason is cheaper than approving weak keywords and paying for the clicks.
- Approving completes the task and tells the Advertising Manager to switch the campaign to CPC by hand; nothing is sent to eBay.

**The loop**
- Who researches: The lister, in their own workspace, with the competitor list beside them.
- Who decides: The Advertising Manager or Management, on the Keyword approvals page.
- A return: Always carries its reason.
- Task lists: There are only two in the whole system: My tasks and Pending approvals. This page feeds them; it does not invent a third.

**Before you decide**
- A keyword document falls due 72 hours after a listing goes live in a CPC campaign, with 24 hours to finish it.

### Potential CPC
Listings that have earned the right to be advertised: Advertising nominates, Management decides.

*Who: Advertising nominates · Management decides · Figures from: The Engine fills the shortlist itself · Checked 22 Dec 2026*

1. **The Engine fills the shortlist on its own** — Fifteen or more sales ever (our completed orders or eBay’s sold count, whichever is bigger), not on cost-per-click now, and no cost-per-click in the last three days. The rule and its numbers are printed from the Engine’s own answer, never typed into the page, so the two cannot drift apart.
2. **Advertising nominates from it** — The shortlist sits at the top of the page, above the hand-written flow. It is a list to nominate from, not a replacement for nominating.
3. **Management decides** — Approval opens a keyword-research task. Once the research is approved, Management, Ops Head, Team Lead or the Advertising Manager press the switch, which only records it as a CPC listing.

**The self-filling rule**
- 15+ sales ever (our orders or eBay’s sold count, whichever is bigger), not on CPC now, no CPC in the last 3 days.
- Printed from the Engine, so the page can never state a rule the Engine is not running.

**Judging a nomination**
- 15+ orders ever says the listing sells. It does not say it sells without advertising: orders made while it was advertised count too.
- No CPC in the last 3 days means you are not reading a rebound from money already spent.
- Check its supplier is alive first: advertising a listing with a dead supplier buys cancellations.
- The rule and its numbers are printed from the Engine, so if the page and the Engine ever disagree, the page is wrong.

**The self-filling rule**
- 15 or more: Sales ever: the bigger of our own completed orders (cancelled and refunded left out) and eBay’s own sold count.
- Not on CPC now: It is not already running a cost-per-click campaign.
- No CPC in 3 days: No click fee and no CPC ad switched on in the last three UK days, today included. General (pay-per-sale) ads do not count.
- Where the rule is printed from: The Engine’s own answer, never typed into the page — so the page cannot state a rule the Engine is not running.

**Worth knowing**
- The self-filled list sits above the hand-written flow: it is a shortlist to nominate from, not a replacement for nominating.
- Advertising nominates · Management decides · after approval a keyword-research task opens, and once that is approved the switch writes “Campaign CPC” on the Main Sheet. It starts no ad on eBay.

**Before you decide**
- The 15 and the 3 days are settings, so they can be changed without a new version; the page prints the live numbers.

## Orders

### Order processing
One UK day of orders: which are bought on AliExpress, why the rest were left, and what was spent.

*Who: Management, Ops Head, Team Lead and every Order Processor · Figures from: The day tabs of the order books, with eBay’s order list behind them · Checked 22 Dec 2026*

1. **An order lands on eBay** — It joins the UK day it came on.
2. **Can it be bought?** — A cancel request, no link, or an unpaid order stops it, and the account’s box says which.
   - Nothing in the way → buy it
   - Cancel request → orange, leave it
   - No link → Supplier sourcing first
3. **A processor buys it on AliExpress** — And writes two things on the row: the AliExpress cost and the AliExpress order number.
4. **Are both written?** — That is the whole test, and it has not changed since 12 October.
   - Both written → processed, and its cost joins the totals
   - One of them → half done
   - Neither → not processed
5. **The buying day is kept** — The first time both are seen, the order is stamped with its buying day. Correcting the cost later changes the amount, never the day.
6. **You read the day** — The top for this day’s orders, the table for this day’s spending. Press any number in the table to see its orders, with item, time bought, cost and AliExpress number.

**The rule**
- Bought = the AliExpress cost AND the AliExpress order number are both on the row. Nothing else counts as processed.
- The team’s own sheet is read first and eBay’s order list behind it.
- A cancelled order is out of every count of work, but if it was already bought its cost is real money and is in the totals, on its own line.

**The money**
- Top right: order cost, cancelled orders already paid for, and the total of the two — for the orders that came that day.
- The table: every account against every order day, and the total spent on the day. It holds only what is written in the sheets.
- Everybody who can open the page sees all of it: costs, totals, eBay sales value and the buyer’s name (owner, 22 December).

**The two totals — never mix them**
- At the top: Only the orders that came on that day, whenever they were bought. Answers: how much of this day’s work is done, and what did it cost.
- In the table below: Everything bought on that day, whatever day the order came — same day, 1, 5 or 10 days old. Answers: how much money left on this day.
- Why they differ: Old orders bought today are in the table and not at the top; this day’s orders bought tomorrow are at the top and not in this day’s table.

**Why an order was left**
- Orange: A cancel request is open on eBay, or the order is cancelled. Do not buy it.
- Yellow: Cancelled, painted yellow by the team in the sheet.
- Still to buy: The link is there and there is no cancel request. Nobody has bought it — this is the one to chase.
- No buying link: It cannot be started until Supplier sourcing adds a link.
- Not in the order sheet: eBay has the order and the day tab does not. Check that account’s order sync before anything else.
- Half done: Cost or order number is written, not both. It is not counted as processed and its cost is not in the total.
- Buyer has not paid: eBay says the payment is pending. Do not buy yet.

**If a figure looks wrong**
- A cost far below normal per order usually means a cost was typed wrong or rows are missing, not that buying went well.
- An order you know was bought but shows as not processed: open its row in the sheet. One of the two cells is empty, or the order number is not on that order’s own row.
- Buying day not certain is only for orders bought before 22:06 UK on 21 December 2026, when the buying time was not kept. They stand in their own column and are never added to a day’s total.
- A past day can still change: a late purchase, a corrected cost or a cancellation is picked up.

**The clock**
- The order’s day: The UK day it came in, as the day tabs hold it.
- The buying day: 03:00 to 03:00 UK. The second shift’s work up to 03:00 counts on the day before. The page stays on the shift’s day until then.
- Costs and order numbers: Read from today’s and yesterday’s tabs every 2 minutes (every 10 from 03:00 to 09:00), and from one older tab each time, in turn.
- Colours, new rows, links: The full copy of the books: the newest 3 days every 15 minutes, older days within the hour.
- eBay orders: Every 5 minutes.
- Chasing: An order older than one business day with no AliExpress order and no link sends a letter to the Order Processors and the Ops Head, and again each time the pile grows by ten.

### All orders
eBay’s own order-status list as a screen — every bucket counted over its own window, not just a day.

*Who: Management, Ops Head, Team Lead, Order Processors · Figures from: The Engine’s converged order truth · Checked 22 Dec 2026*

1. **Every order is put in its bucket** — From the Engine’s own settled copy, not from day tabs. All = 90 days, Dispatched and Cancelled = 30 days, Needs processing = 10 days.
2. **Needs processing is a bucket of its own** — Open orders of the last 10 days without both the AliExpress cost and the AliExpress order number. The order books are read every 2 minutes and the portal’s own add box feeds it too.
3. **One tap copies the AliExpress order number** — Because that number is what tracking is pulled with.
4. **Archived is history, never “late now”** — It holds open orders whose ship-by passed more than 14 days ago. Most were delivered and never tracked on eBay, but the portal does not prove it: a never-sent order ends up here too.

**Rules**
- Counted from the converged truth, not day tabs: All = 90 days, Dispatched and Cancelled = 30 days, Needs processing = 10 days.
- Archived ≠ late. It is history.
- Needs processing = the AliExpress cost or order number is missing, order placed in the last 10 days. An older unbought order drops out of this bucket.

**Judging the buckets**
- Needs processing is the only bucket that costs money every hour it sits.
- Archived is every still-open order whose ship-by passed more than 14 days ago. Most were delivered and never tracked, but an order nobody ever sent lands here too, so check it.
- A bucket that jumps overnight is usually a status sync, not a real change; check sync health before acting.

**The buckets, and what they mean**
- Needs processing: Open orders of the last 10 days missing the AliExpress cost or the AliExpress order number (both are needed), with no tracking recorded. The order books are read every 2 minutes.
- Archived: Still open on eBay with a ship-by more than 14 days past. Usually delivered and never tracked; the portal does not check that it was delivered.
- Counted how: From the Engine’s settled truth, not from day tabs. Each bucket has its own window: All 90 days, Dispatched and Cancelled 30 days, Needs processing 10 days.
- One-tap copy: The AliExpress order number, because that number is what tracking is pulled with.

**Before you decide**
- Overdue leaves out any order that already has tracking recorded, even if eBay has not marked it sent.

### eBay Live Tracking
Where every parcel is, on the day it was ordered: left China, arrived in the UK, with the courier, out for delivery, delivered, refused.

*Who: Management, Ops Head, Team Lead, Order Processors, CS · Figures from: The order books, tallied against eBay’s own order list · Checked 22 Dec 2026*

1. **Every 15 minutes the books are mirrored** — Each account’s day tabs are copied into the Engine — row colours included, because a colour carries meaning.
2. **The tracking is read every hour** — A round each hour from 07:00 to 21:00 UK, until the parcel is delivered.
3. **Is the row yellow or orange?** — That is a cancelled order.
   - Yellow / orange → taken out of the day’s count
   - Normal row → counted
4. **The day is tallied against eBay** — The book’s day total must agree with eBay’s own order list — the day’s number is absolute, not the sheet’s opinion.
5. **You press a day, and it opens** — Days run 1 to 13 (1 = today’s orders, 13 = the orders placed thirteen days ago) and roll forward at midnight. Longer spans of 15, 20, 25, 30 days or your own dates.
6. **Delivered means confirmed by the tracking** — Not what the sheet says. Nothing is listed until a box is pressed, and pressing a lit box puts the list away.

**How the page behaves**
- Every number is a box you press, and it opens exactly its own orders, in place.
- Nothing is listed until a box is pressed — press the lit box again to put it away.
- Every reason a parcel is expected to miss is explained on the page itself, never left as a guess.

**The speed tiers**
- Listings are sorted into tiers: everything delivered by day 7–10, by day 11–15, or later.
- The standing re-valuation runs at 00:00, 12:00 and 17:00 UK with a daily snapshot, and marks each listing new, improved, worsened or dropped.

**The supplier problems card**
- Up to three supplier links per selling listing, covering every listing that sold in the last 28 days.
- The eyes on those links are the office reader, not the Engine: the Engine’s own read can only say “the page exists”, because AliExpress keeps the title of a product that is gone.
- If AliExpress shows a robot check, the reader stops and waits for a person. We never route around a rate limit.

**Judging a slow parcel**
- Still in China past day 4 → the supplier is slow, not the courier. That is a Supplier sourcing problem.
- Arrived UK, no courier scan → wait a day; the handover scan is the usual gap.
- No movement at all past day 11 → treat it as late and possibly lost. Name a replacement or refund only when the courier has confirmed it lost in transit.
- Delivered means the tracking says so. The sheet saying so is not evidence.
- Fleet reference: 76.5% of parcels arrive inside 7 days, and the China leg is 59% of the gap on the slow ones.

**The clock on a parcel**
- Books mirrored: Every 15 minutes — each account’s day tabs, row colours included, because a colour carries meaning.
- Tracking read: Every hour from 07:00 to 21:00 UK until delivered.
- Days on the page: 1 to 13 — day 1 is today’s orders, day 13 the orders placed thirteen days ago; they roll forward at midnight.
- Longer spans: 15, 20, 25, 30 days, or your own two dates.
- Yellow or orange row: A cancelled order — taken out of the day’s count. The team must paint yellow. Orange counts only when the Engine accepted the cancellation itself; a row painted orange by hand is still counted.
- The day total: Tallied against eBay’s own order list. The day’s number is absolute, not the sheet’s opinion.
- Delivered: Confirmed from the tracking, never from what the sheet says.

**The speed tiers**
- Everything delivered by day 7–10 · by day 11–15 · later.
- The standing re-valuation runs at 00:00, 12:00 and 17:00 UK, takes a daily snapshot, and marks each listing new, improved, worsened or dropped.

**The supplier problems card**
- Up to three supplier links per selling listing, covering everything that sold in the last 28 days.
- The Engine’s own read can only say “the page exists” — AliExpress keeps the title of a product that is gone — so the eyes are the office reader.
- Choice alternatives are judged at 4.9 rating, 5,000 sold, 500 reviews.
- If AliExpress shows a robot check the reader stops and waits for a person. We never route around a rate limit.
- Everything on the page is a box the reader presses; nothing is listed until a box is pressed, and pressing a lit box puts it away.

**Before you decide**
- The rule is 10 days. “Will miss” means past day 10, day 9 or later with no UK scan, in the UK with no courier on day 10 (or day 9 after 12:00), or not delivered by 20:00 on day 10.
- An order cancelled on eBay is still counted until its row in the book is painted yellow.

### Today’s orders
The processor’s own workspace for the day: the orders in front of them, and the two things they must write on each.

*Who: Order Processors, Management and Ops Head write · Team Lead records tracking only · CS reads · Figures from: The live order book of each account · Checked 22 Dec 2026*

1. **You work down today’s orders** — Each row is the order as the workbook has it.
2. **You record the purchase** — The AliExpress cost and the AliExpress order number — the same two things Order processing counts.
3. **When it ships you record the tracking** — Which is what the delivery pages then follow.
4. **The sheet’s own words are kept, typos and all** — Two columns both called “order number” in different cases, “Ali Express Link” as two words, trailing spaces — they are told apart by a hint, never by renaming a column the team reads every day.
5. **Earnings and buyer addresses are decided by the server** — This screen renders what it is handed and works nothing out, so there is no rule here to get wrong — and no field is merely hidden by styling.

**Rules**
- A field that is not in the payload is not drawn, rather than drawn empty — the address block sits in 14 different places and is missing from 7 tabs entirely.
- Replacement rows have no new-link column, so that field comes from what the server says is writable.

**What a processor must not do**
- Do not rename a column to make it tidier — the whole chain matches on those exact words, trailing spaces included.
- Do not put two costs in one cell. It has broken the books before.
- Do not record tracking against the replacement; it goes on the original eBay order.
- Do not leave the cost blank “for now”: a row without both fields counts as not processed, and stays in Needs processing until both are there.

**The two things that must be written**
- AliExpress cost: What was paid for it.
- AliExpress order number: Both together are what counts as processed.
- Then, when it ships: The tracking — which is what the delivery pages follow.

**Why the labels look odd — and must stay that way**
- The live tabs carry “Order number” (column B, eBay) and “Order Number” (column M, AliExpress) — same letters, different case. They are told apart by a hint, never by renaming a column the team reads every day.
- “Ali Express Link” is two words on the sheet; “Cost ” and “Image Link ” carry trailing spaces on wide tabs and none on narrow ones.
- The post-to block floats across 14 column positions and is missing from 7 tabs entirely — so no address field is ever assumed present; each renders only if the payload carries it.
- REPLACEMENT rows have no new-link column, so that field is drawn from what the server says is writable.
- Order earning and every buyer address field are decided server-side; this screen renders what arrives and derives nothing, and no field is ever merely hidden by styling.

**Before you decide**
- Upload to eBay sends the tracking to the buyer’s order on eBay at once; it is not a draft.

### Replacement orders
When a buyer is getting the item again: who may ask, who approves, and who buys it.

*Who: CS, Team Lead, Management and Order Processors raise · Management approves · Figures from: The replacements desk · Checked 22 Dec 2026*

1. **Somebody raises a replacement** — Against any order, with a preset reason. A custom reason demands an explanation.
2. **Management approves it first** — Since October nothing goes straight through.
3. **On approval it lands on today’s tab** — In that account’s live order book, headed REPLACEMENT ORDER, and a task goes to the handling Order Processor.
4. **The processor buys it and records it** — The AliExpress cost, the AliExpress order id, and — once it ships — the tracking, added on eBay against the original order.
5. **The tracking completes the task** — And everything stays on the archive.

**Rules**
- Management approves before anything is bought.
- The replacement is written against the original order on eBay, not as a new order of its own.
- Nothing leaves the archive — a replacement is part of that order’s story for good.

**Before approving one**
- Is the first parcel genuinely lost, or merely slow? Day 11 with no movement is the working line.
- A replacement costs the item again and earns nothing — weigh it against a refund, which costs the earning only.
- If the supplier is the cause, fix the supplier on Supplier sourcing or the same thing happens next week.
- The tracking goes on the original order, or eBay still counts it as not received.

**The lifecycle, since 1 October**
- Who may raise one: CS, Team Lead, Management and Order Processors — with a preset reason; a custom reason demands an explanation.
- Who approves: Management, first. Nothing is bought on one person’s say-so.
- On approval: The item lands on today’s tab of that account’s live order book, headed REPLACEMENT ORDER.
- Then: A task goes to the handling Order Processor, who records the AliExpress cost and order id.
- The tracking: Added on eBay against the original order — and recording it completes the task.
- The archive: Everything stays. A replacement is part of that order’s story for good.

**Before you decide**
- What the processor records on the desk stays on the desk: the order-book row must be filled and the tracking added on eBay separately.

### Sourcing links
Three supplier slots for every active listing, and the queue of listings that have none.

*Who: Order Processors, Team Lead, Management · Figures from: The sheets’ supplier columns plus the portal’s own overrides · Checked 22 Dec 2026*

1. **Links from the Main Sheet arrive through the Engine** — Supplier 1, 2 and 3.
2. **A link typed here is kept in the portal’s own store** — And it wins the merge — so a sheet push can never erase what somebody typed.
3. **Has a listing no link recorded at all?** — Then it is somebody’s job today.
   - No link → it goes on the Missing tab, sorted by 30-day sales
   - At least one, even a dead one → listed normally
4. **The 09:00 letter points at it** — Every day the Missing tab is not empty, the Order Processors are letter-ed. The Missing tab IS their queue.

**Rules**
- Three slots per active listing.
- A link typed in the portal beats the sheet and cannot be overwritten by a push.
- Missing is sorted by 30-day sales — the listing that sells most gets a supplier first.

**Judging the Missing tab**
- It is sorted by 30-day sales: the top row is the listing losing the most money by having no supplier.
- A link typed here cannot be overwritten by a sheet push — so typing it is the permanent fix, not a patch.
- Three slots exist so a dead supplier is not an outage. This page does not test links: a dead supplier shows on Supplier problems, not on Missing.
- 16 December audit: 223 listings sell 2+ a week, and 15 of them had a dead supplier.

**The rules**
- Three slots: Supplier 1, 2 and 3 per active listing.
- Where links come from: The Main Sheet’s supplier columns, through the Engine.
- A link typed here: Lives in the portal’s own store and wins the merge — a sheet push can never erase it.
- The Missing tab: Active listings with no link recorded at all, sorted by 30-day sales. A dead link still counts as a link, so a listing whose supplier died does not show here.
- The 09:00 letter: Points the Order Processors at it every day it is not empty. The Missing tab IS their queue.

**Before you decide**
- Order Processors, Team Lead, Management and Ops Head can edit; the Advertising Manager and CS only read. Clearing a portal link brings the sheet’s link back.

## Listings

### All Account Listings
Every live listing on every account, in one searchable database.

*Who: Management, Ops Head, Team Lead, Advertising Manager, CS, Order Processor, Listing Manager · Figures from: The Engine’s own copy, refreshed from eBay every hour · Checked 22 Dec 2026*

1. **Every hour at :40 the listings are pulled from eBay** — listingSync writes them into the Engine, which is what this page reads — so it answers in about a fifth of a second.
2. **Every 15 minutes ended listings are marked** — A listing that is no longer live stops appearing as live.
3. **The Engine strips the columns your role may not see** — Profit and campaign fields simply do not arrive for a role outside the matrix — the page renders what it was sent and works nothing out for itself.
4. **You search and read** — Each row carries a source chip: API (from eBay) or SHEET (facts from the workbooks).
5. **Read-only** — Nothing on this page changes a listing on eBay.

**Rules**
- The page derives nothing. If a column is missing, your role was not sent it.
- API chip = read from eBay on the hourly sync. SHEET chip = a fact kept in the workbooks.
- Read-only in this version — editing a campaign from the row is a later phase.

**What to check on a listing here**
- Is it still live — ended listings are marked every 15 minutes, so a listing shown live was live within the quarter-hour.
- The chip speaks for the row, not for every figure: API means eBay itself listed it. The cost and supplier on an API row can still come from the workbooks.
- A missing column is a role limit, not a gap in the data.
- To change anything, go to the page that owns it — this one is read-only by design.

**How it stays fast and true**
- Every hour at :40: Listings are pulled from eBay into the Engine — which is what this page reads, in about a fifth of a second.
- Every 15 minutes: Ended listings are marked, so what is no longer live stops appearing as live.
- The source chip: API = read from eBay on the hourly sync. SHEET = a fact kept in the workbooks.
- Your columns: Whatever the server sent after stripping what your role may not see — the page derives nothing.

**Worth knowing**
- If a column is missing, your role was not sent it — it is not hidden by styling.
- Read-only in this version; editing a campaign from the row is a later phase.

### Go-live desk
Where a lister’s finished draft is published on eBay and becomes a real listing.

*Who: Only the named publishers see it and may publish · Figures from: The listing work store · Checked 22 Dec 2026*

1. **A lister finishes a draft and leaves it** — It arrives on this desk straight away. The desk is shared: every publisher sees every waiting draft.
2. **A publisher opens the draft on eBay and publishes it** — The portal does not publish for you — you do it on eBay, as the account.
3. **You type the Item ID back into this page** — This is the step that matters. Nothing downstream happens until the Item ID is entered here.
4. **Entering the Item ID closes the listing task** — It raises one task, the campaign task for the Advertising Manager. The listing’s own £3 campaign follows overnight, and its 7-day revision comes from the listing’s own clock.
5. **Not good enough to publish?** — Send it back instead.
   - Send back → returns to the lister with your note
   - Publish → enter the Item ID here
6. **A published draft does not come back** — The desk remembers what it has dealt with, so a draft you just made live cannot reappear on the next refresh.

**The chain**
- Lister leaves the draft → publisher publishes on eBay → Item ID typed here → campaign task for the Advertising Manager → own £3 campaign overnight → 7-day revision.
- Only the named publishers may publish; the server decides that, not the screen.
- Returning a draft reassigns it — it goes back to the lister with the note you wrote.

**After go-live**
- At UK midnight every lister’s desk is topped up to eleven open listing tasks from the Send to listers box.
- The new listing enters the advertising rules at Rule 1: its own campaign at £3 a day, day 1 starting 06:00 the next morning.

**What goes wrong at go-live**
- Item ID not entered — the single most expensive mistake on this desk: the Advertising Manager gets no campaign task, and the lister’s work stays open. (The portal still gives a listing it finds on eBay its own campaign overnight.)
- Published on the wrong account → the campaign and the books follow the account, so this has to be caught here.
- Sent back with a vague note → the lister cannot act on it. The page refuses an empty note.
- A draft reappearing after you published it is not a bug — the desk remembers; a reappearance means the Item ID never landed.

**What happens after the Item ID is entered**
- At once: a campaign task for the Advertising Manager, and the listing task is completed. Overnight, about 00:05 UK in winter, the portal makes the listing its own campaign at £3 a day; day 1 starts 06:00.
- No supplier task is raised; that was retired on 14 October. The hunt’s supplier links are saved with the listing.
- No revision task is raised now. Seven days after go-live the listing appears on the Advertising Manager’s 7-day Revision page, and his decision raises the lister’s task.

**Rules of the desk**
- Who may publish: Only the named publishers — the server decides that, not the screen.
- Publishing itself: Happens on eBay, as the account. The portal does not publish for you.
- Sending a draft back: Returns it to the lister with your note, and it appears on Listing corrections.
- A published draft: Does not come back on refresh — the desk remembers what it has dealt with.
- After go-live: At UK midnight every Item Lister and Listing Manager is topped up to eleven open listing tasks from the Send to listers box.

**Before you decide**
- Delete draft removes the draft for good and cannot be undone; use Send back unless it must never go live.
- Listings on Yaseen Bhai and Rabia Masood get no automatic campaign and no 7-day revision: they are worked by hand.

### Listing desk
Every lister’s name across the top; press one and everything sitting with them opens.

*Who: Listing leads, Team Lead, Management look · only Management and Ops Head take back · a lister sees their own · Figures from: The listing task store · Checked 22 Dec 2026*

1. **You press a lister’s name** — And every task sitting with them opens, with its status.
2. **You press a task and the listing itself opens** — The job card, the comment trail, and the hunt it came from — all in one place.
3. **Take back, or delete** — Take back returns the item to Send to listers so somebody else can have it. That is how a listing stuck in one person’s tasks is found, read and freed.
4. **A lister rejects back with a reason** — Their own work, their own reason — unchanged by any of the above.

**Rules**
- The desk is lister-first: people across the top, work underneath.
- Take back is the cure for a stuck listing — it goes back to the approved pile rather than being deleted.

**Finding and freeing stuck work**
- Press the lister, not the task list — the desk is built people-first because that is how work gets stuck.
- Take back returns the product to Send to listers; use it when somebody is away or overloaded.
- Delete task ends the product for good: the hunt is marked deleted, is never sent to a lister again, and it cannot be undone. To free a stuck job use Take back.
- The comment trail and the hunt it came from are on the card, so you do not have to ask the hunter.

**What each press opens**
- A lister’s name: Every task sitting with them, with its status.
- A task: The listing itself — the job card, the comment trail, and the hunt it came from.
- Take back: Returns the item to Send to listers so somebody else can have it. This is how a stuck listing is freed.
- Delete task: Kills the product for good, not only the job. It cannot be undone.
- A lister’s own view: Their work, and reject-back with a reason — unchanged.

**Before you decide**
- Send back to a hunter (Management and Ops Head) returns the product to Revision required with a deadline of two days at most; no action works once an Item ID exists.

### Listing corrections
Listings sent back to a lister to be put right, and whether they have come back.

*Who: Management and listing leads see everyone’s · a lister sees their own · Figures from: One feed that judges which listing tasks still need correcting · Checked 22 Dec 2026*

1. **A listing is sent back** — Either from the Go-live desk, or as a note management raises from any task card or from this page.
2. **The correction stays open** — Until the lister hands the corrected draft back, the listing is submitted or live, or management marks it fixed. It cannot quietly lapse.
3. **The lister resends from the row** — Leave it in draft, or send it back here.
4. **Management can send it back again, or mark it fixed** — Grouped by lister, so a person’s backlog is one block rather than scattered.

**Why the page exists**
- Listings were being sent back and the listers had no way to send them forward again. This is that way.
- Raising a correction writes only the portal’s own list; a resend, or a send-back from go-live, also moves the listing task.

**Judging a correction backlog**
- Grouped by lister — one person with many open corrections is a training problem, not a volume problem.
- A correction cannot lapse: it stays open until the draft comes back, the listing goes live, or Management marks it fixed.
- If the same correction is raised twice on one listing, the note was not specific enough the first time.

**When a correction closes**
- The lister hands it back: Leave in draft, or resend here.
- The listing goes live: Or is submitted.
- It is marked fixed: By Management, Ops Head, a Listing Manager or the Team Lead.
- Until then: It stays open — a correction cannot quietly lapse.

**Why the page exists**
- Listings were being sent back and the listers had no way to send them forward again.
- One feed judges which new-listing tasks still need correcting: the sheet’s own “returned:” notes from the Go-live desk, plus notes management raises from any task card.
- Raising a note does not touch the tasks sheet, but a lister’s resend and sending back a draft that sits at go-live do write it.

### Revision desk
One home for listing revisions: the ones the system queued by itself, and the ones a person raises.

*Who: Listing leads, Team Lead, Management · Figures from: The nightly qualifier and the raise form · Checked 22 Dec 2026*

1. **Every night the qualifier looks for listings that are not selling** — Live seven days or more, never sold and not revised in the last 14 days becomes a revision task on its own, up to 15 a night.
2. **Or you raise one by hand** — From the form on the same page, assigned to a person.
3. **The revision is done and the listing goes back out** — Its 72-hour archive lives on the 7-day revision page.
4. **The advertising rules push the same way** — Rule 4 hands a listing to the revision agent at 72 hours or £5 spent; rule 5 at 7 days or the next £5. A listing at ROAS 5 or more is skipped, and the agent builds the search-query campaign.

**Rules**
- The auto-queue rule: live 7+ days, never sold, not revised in 14 days. At most 15 a night, and it stops while 25 are open.
- The counts and the raise form sit on the same page, so queueing and doing are not two screens.

**What a revision is for**
- A listing live 7+ days with no sales is not a bad product yet — it is usually title, photo, price or dispatch time.
- The advertising rules push the same listing at 72 hours and 7 days, so the queues overlap by design.
- Revising without changing anything buyers see wastes the attempt; the ladder only gives a listing so many.

**What queues a revision**
- The nightly qualifier: Live 7+ days, never sold, not revised in the last 14 days, and no auto-revision in the last 30. It gets a 72-hour deadline. Yaseen Bhai’s and Rabia Masood’s accounts are never queued.
- By hand: The raise form on the same page, assigned to a person.
- The advertising rules: Rule 4 asks for the first revision at 72 hours or when £5 is spent, whichever is first; rule 5 for the second at 7 days or the next £5. A listing at ROAS 5 or more is skipped. The revision agent builds the SQR campaign, not the portal.
- The 72-hour archive: Lives on the 7-day revision page, not here.

**Before you decide**
- The night run stops adding when 25 automatic revisions are open, and tells Management once a day.

### Listing decisions
The final desk for a listing that has had its chances — the ladder’s last rung.

*Who: Management and Ops Head decide · Team Lead reads · Figures from: The listing ladder · Checked 22 Dec 2026*

1. **A listing climbs the ladder** — Go-live, first revision, second revision, and so on.
2. **On day 14 it reaches the final desk** — Only if it has had no sale since day 7. A sale takes it off the ladder.
3. **The 7-day zero-sale board and the 14-day review were retired on 20 December 2026** — The advertising rules took over that job, so those two boards were removed rather than left running in parallel. What remains is the 20-day desk, unchanged.

**Rules**
- Only the 20-day final desk is live.
- A rule that has been replaced is deleted, not left running quietly beside its replacement.

**The 20-day call**
- A listing arrives here on day 14 if it has had no sale since day 7. The choices are keep running, revise again, or end the listing.
- Check the supplier is alive before ending — a dead supplier makes any listing look like a failure.
- The 7-day and 14-day boards were retired on 20 December because the advertising rules now do that work; do not look for them.

**What is live and what was retired**
- Live: The final desk, still titled 20-day, but a listing reaches it on day 14 with no sale since day 7.
- Retired 20 Dec 2026: The 7-day zero-sale board and the 14-day review — the advertising rules took over that job.
- Why retired, not parked: A rule that has been replaced is deleted, never left running quietly beside its replacement.

**Before you decide**
- End listing does not end it on eBay: it creates a two-day task for a person to do it.
- Only listings that went live through the portal are on the ladder; Yaseen Bhai’s and Rabia Masood’s accounts never are.

### Assigned listings
A lister’s own workspace: the products handed to them, and the gate they pass each one through.

*Who: Listers · Figures from: Their own listing work · Checked 22 Dec 2026*

1. **Products arrive from the approved pile** — Topped up to eleven at UK midnight.
2. **The lister builds the listing** — With the sheet’s own column names in front of them — typos and all, because this screen only reads those names and correcting them here would break the match.
3. **The Item ID gate** — Once published, the item number is entered — and that is what starts everything downstream.
4. **Nothing on a lister’s screen is profit** — No profit, no return on investment, no analysis — the server does not even send those fields, and nothing here works one out from the source price.

**Rules**
- The two-stage clock and the Item ID gate are what move a listing forward.
- A lister is never sent profit or ROI here, but does see the source price and the intended selling price, and may open the Order earning calculator.

**What a lister is judged on**
- Entering the Item ID is the step that matters — everything downstream waits on it.
- Every lister is topped up to eleven products at UK midnight; a desk that is empty before midnight means the approved pile ran dry, not that the lister is fast.
- No profit figure is ever sent to this screen, so a lister cannot and should not be asked to judge margin.

**The gates a listing passes**
- Where products come from: The approved pile — topped up to eleven at UK midnight.
- The two-stage clock: What keeps a job moving rather than sitting.
- The Item ID gate: Entering the number completes the listing task, creates the campaign task for the Advertising Manager and starts the day-7 and day-14 checks.
- The column names: The live sheet’s own, typos included — this screen only reads them, and correcting them here would break the match.
- Money: No profit, ROI or analysis is sent to a lister. The source price and the intended selling price are shown, because the listing needs them.

**Before you decide**
- The top-up deals the oldest approvals first with a two-day deadline, and never deals to Rabia’s or Yaseen’s accounts unless the owner picked them.

### Listings archive
Every completed listing job and revision by every lister, newest first.

*Who: Every lister, and the leads · Figures from: The task mirror · Checked 22 Dec 2026*

1. **A finished job joins the archive** — With who did it and when.
2. **Every lister sees the whole team’s archive** — On the owner’s instruction — so a lister can see how the work is done, not only their own.
3. **A “Mine” chip narrows it to your rows** — The team view is the default; your own is one press away.

**Rules**
- The archive is collective, by the owner’s decision.
- If the Engine cannot be reached it falls back to your own work rather than showing nothing.

**What it is good for**
- Reading how a strong listing was actually written, before writing your own.
- Settling who did what, with a date, without asking anybody.
- If the Engine is down it falls back to your own work — a short archive does not mean work disappeared.

**The rules**
- Whose work: Every lister’s, newest first — the archive is collective, by the owner’s decision.
- Why collective: So a lister can see how the work is done, not only their own.
- The Mine chip: Narrows it to your rows in one press.
- If the Engine is unreachable: It falls back to your own work rather than showing nothing.

**Before you decide**
- It loads the newest 1,500 completed rows, not the whole history.

### Pipeline
The whole product journey as one board: hunted → approved → listing → keyword research → live with a campaign → revision.

*Who: Management, Ops Head, Team Lead · Figures from: Read-only, from the screens that own each stage · Checked 22 Dec 2026*

1. **Each stage counts what this feed gives you** — Hunted, Approved and CPC research are the company’s. Listing, Live + campaign and Revision hold only your own tasks, so do not read them as the fleet’s backlog.
2. **A card is a door** — Press it and the screen that actually owns that work opens.
3. **Nothing on this board writes** — It is a view of six other places, and it never becomes a seventh place where work is done.

**The stages**
- Hunted · Approved · Listing · CPC research · Live + campaign · Revision.
- A stage that is full tells you where the next bottleneck is before anybody complains about it.

**Reading the board as a manager**
- A pile at Approved → listers are the bottleneck.
- Listing shows only tasks on your own desk; for everybody’s, open the Listing desk by person.
- A pile at CPC research → Potential CPC nominations waiting for Management, being researched, or waiting for the switch; open the card to see which.
- Revision shows only revisions on your own desk; the fleet’s are on the Revision desk.

**The six stages**
- Hunted: Submitted by a hunter.
- Approved: Cleared the gate, waiting for a lister.
- Listing: With a lister now.
- CPC research: Keywords being worked out.
- Live + campaign: The Item ID is in; the campaign may still have to be set.
- Revision: Being fixed.

**Worth knowing**
- A card is a door — it opens the screen that actually owns that work.
- Nothing on this board writes. It is a view of six other places and never becomes a seventh.
- A full stage tells you where the next bottleneck is before anybody complains about it.

**Before you decide**
- Each column draws at most 10 cards; read the count, not the cards.

### Order earning calculator
The owner’s own earning calculator, ported into the portal symbol for symbol.

*Who: Ten roles, listers, hunters, Order Processors and CS included · only Management and Ops Head see the fee breakdown and the VAT section · Figures from: The owner’s own calculator file · Checked 24 Dec 2026*

1. **You enter the sale and the category** — And the calculator does exactly what the team’s own tool does.
2. **The fees are worked out in bands** — Final value fee by category, charged marginally band by band — not one flat rate.
3. **Then the rest of the real charges** — The per-order fee, the regulatory charge, the advertising rate as a share of the sale, VAT on all fees, and cost-per-click with its own VAT.
4. **It is a port, not a re-think** — The earlier version asked for a flat fee per account and knew nothing of the bands, the per-order fee above £10, sale discounts or the VAT section — so every number it printed disagreed with the tool the team actually uses.

**What it charges**
- Banded final value fee by category · per-order fee 10p / 30p / 40p · 0.35% regulatory charge.
- Advertising as a percentage of the sale · 20% VAT on all fees · CPC × 1.2.
- And the VAT-to-HMRC section in the sheet’s own convention.
- The Hunting page works its profit with this same sum (24 December): one formula, held together by a test across every category. A Hunting row opens this calculator filled in — price, supplier cost, our ad cost per order, title and category.

**Using it to make a call**
- Enter the real selling price and the real category — the fee is banded, so the category changes the answer.
- Net profit here is the earning, less the AliExpress cost, less CPC with its VAT. The VAT owed to HMRC is shown separately and is not taken off.
- CPC carries its own VAT (× 1.2) and is not inside eBay’s fees; general-campaign advertising is.
- If the answer disagrees with the team’s own sheet, something was entered differently — the maths here is that file, symbol for symbol.

**What it charges, symbol for symbol**
- Final value fee: Banded by category and charged marginally, band by band — not one flat rate.
- Per-order fee: 10p / 30p / 40p — the 40p applies above £10.
- Regulatory charge: 0.35%.
- Advertising: The Promoted-General rate as a percentage of the sale.
- VAT: 20% on all fees; CPC × 1.2 for its own VAT.
- VAT to HMRC: The sheet’s own convention.

**Why it is a port, not a re-think**
- The earlier version asked the backend for a flat per-account fee and knew nothing of the category bands, the per-order fee above £10, sale discounts, the ad rate or the VAT section — every number it printed disagreed with the tool the team actually uses.

## Hunting

### Hunt approvals
Where a hunter’s proposed product is approved, refused, or sent back for more work.

*Who: Management and Ops Head decide — a Team Lead can look but not decide · Figures from: The hunting database, mirrored live into a backup workbook · Checked 22 Dec 2026*

1. **A hunter submits a product** — The full hunt — the product, its supplier links, the competitor reading and the hunter’s own profit calculation.
2. **It is written into the backup workbook the same moment** — Pending for approval · Approved · No approved — the same columns as the database.
3. **A reviewer decides** — Approved, Not approved, or Revision required. A refusal carries a reason — the chips write it for you.
4. **Does it clear the money test?** — The £4 profit principle is the standing rule.
   - Under £4, thin margin, or the AliExpress price is high against the competitor → refuse, with the reason
   - Clears it → approve
5. **Every 5 minutes the mirror is repaired** — A status edited straight in a sheet, a row somebody dragged, a write that never landed — the sweep finds it and puts it back.
6. **Approved products reach the listers** — They wait in the Send to listers box. Management or the Ops Head sends them by hand, and at UK midnight each lister is topped up to eleven open listing tasks from it, oldest approval first.

**Three rules of the backup workbook**
- Nothing is ever deleted. A product that leaves the database keeps its row at the bottom of the tray it was last in.
- An empty read is refused, not mirrored — a Google fault cannot blank the file.
- Do not rename the three tabs. The portal finds them by name.

**Reasons a hunt is refused**
- Profit too thin after fees · breaks the £4 profit principle · profit too small for volume · AliExpress price high against the competitor’s price.
- The reason chips compose the comment; free text is welcome around them.

**Who may see what**
- Hunters do not get a link to the backup workbook — it holds every hunter’s rows and their profit figures.
- Reviewers reach it from Hunt approvals → Backup sheet.

**Reviewing a hunt properly**
- Recompute the profit with the Order earning calculator rather than trusting the hunter’s figure.
- Open the supplier links and check the product is live, shipping to the UK, and at the price claimed.
- Check the competitor’s selling price against the AliExpress price — a thin gap is the most common refusal.
- A refusal with a reason trains the hunter; a refusal without one produces the same hunt next week.
- Approving does not assign a lister — that is the separate Send to listers step.

**Why a hunt is refused**
- Profit too thin after fees.
- Breaks the £4 profit principle.
- Profit too small for the volume it would need.
- The AliExpress price is high against the competitor’s selling price.
- The reason chips compose the comment; free text is welcome around them.

**The backup workbook — three rules**
- Nothing is ever deleted: A product that leaves the database keeps its row at the bottom of the tray it was last in.
- An empty read is refused: Not mirrored — so a Google fault can never blank the file.
- Do not rename the three tabs: The portal finds them by name: Pending for approval · Approved · No approved.
- The repair sweep: Every 5 minutes: a status edited straight in a sheet, a dragged row, a write that never landed.
- Who may open it: Reviewers, from Hunt approvals → Backup sheet. Hunters are not given the link — it holds every hunter’s rows and profit figures.

**Before you decide**
- Send back for revision and Not approved both need a written comment; a send back also gives the hunter a task due in 24 hours.

### Hunting dashboard & intelligence
What UK drop shippers are selling now, the identical supplier found by picture, and the profit by the company calculator — with the hunters’ own board, one page since 19 December.

*Who: Hunters see the research tabs · Management, Ops Head and Team Lead also see My desk and the AliExpress API tab · Management and Ops Head set the Criteria · Figures from: The hunt store and the Engine’s market scans · Checked 24 Dec 2026*

1. **The page opens on Opportunities → Drop-ship winners** — One line of the day’s figures, then the list, then the summary tiles. Each figure is a click into its view. The winners draw first (the copy kept on your device at once, the fresh list about a second later); the board’s own figures fill in under them. The lists are rebuilt every three minutes; the total of UK listings tracked is counted once in twenty minutes.
2. **Every hour at minute 13 the scanner searches 20 keywords on eBay UK** — UK-located listings only. New hunter keywords first, then this month’s and the next two months’ season keywords (kept fresh every 3 days), then never-scanned ones, then keywords that scored 50+ (daily), the rest weekly. The “newly listed” search runs once a week per keyword.
3. **Then 44 sold counts are read** — Second readings (4 in 10): shortlisted listings every day and a half, a listing with 15+ sold a day after its first reading, known sellers every 3.5 days, the rest weekly. First readings: drop-ship-size sellers first, a new listing once it is 6 days old, and the listings of a drop-ship seller’s own shop. A listing with options has every option added up.
4. **Then two drop-ship sellers’ shops are opened** — One eBay call each: up to 60 of the seller’s UK listings we do not hold join the tracker. Watched sellers first, then sellers with a winner; a shop is opened again after 7 days; an ignored seller never. The last 250 eBay calls of the day are kept for the hunters’ own research.
5. **Once a night (02:13 UK) keywords are mined from the winners’ titles** — Two- and three-word phrases carried by 3+ winning listings from 2+ different sellers, never a brand, at most 25 a night. A mined keyword scanned three times that never found a 45+ listing switches itself off.
6. **Our own products are removed** — Every candidate is checked against every title we have ever listed on any account (live or ended) and every approved or pending hunt — 3,000 an hour, round and round.
7. **AliExpress is searched by picture in Hasib’s Chrome** — The idle AliExpress reader searches one candidate every 10 minutes by its photo; the hourly reader takes up to 2 more by words. Order: shortlisted, drop-ship winners, Deep-research keywords, new listings selling 10+, best scores. A slider or robot check is never touched.
8. **Terapeak is read in the background** — Up to 40 a day, 3 waiting at once, a hunter’s paste always first: Deep-research keywords, this month’s and the next two months’ season keywords, the best keywords.
9. **A hunter sorts, narrows, opens the detail, shortlists or presses Hunt this** — Hunt this opens Product hunting 2 filled in; only supplier links of the same product travel with it, the same-photo ones first.
10. **Management reads My desk and sets the Criteria** — Every hunter at once; the big-seller ceiling and the minimum profit are Criteria fields. The sales bar is the owner’s.

**Rules**
- UK only: listings located outside the UK are never scanned, shown or kept (owner, 22 December).
- Never a product we already list: a title 60%+ alike to anything we have listed or hunted is hidden everywhere on this page.
- The sales bar (owner, 24 December): 30+ sold in 15 days or 60+ sold in 30 days. Rising = under 30 days old, 8+ sold and selling 2 or more a day.
- Drop shippers, not huge sellers: a seller with 50,000 feedback or more is a big seller (Criteria: “Big seller above”) and is left out of the winners and the Sellers tab. The drop-ship score (0–100) reads the feedback count, the brand, the Top Rated badge, the delivery promise and whether the identical product is on AliExpress; 55+ shows the Drop-ship badge.
- The supplier must be the identical product: found by picture; a result whose title disagrees is a different product and is never shown or copied.
- The profit is the company calculator’s, to the penny; there is no separate fee setting on this page.
- No half-baked rows on All opportunities: sold count read and a supplier read with its price, or the row waits off the board. Near-identical listings fold into one (“+N alike”).
- Keyword chips are built from the rows at the chosen score, each with its count — a chip never opens an empty table.
- Eligible for a supplier search: UK, sold count read, not ours, and score 45+, or a drop-ship-size seller’s listing with 30+ sold that sells 2 a day or was listed within 30 days, or a Deep-research keyword with 3+ sold, or new (under 60 days) with 10+ sold.
- Hunting has its own eBay budget: 3,200 Browse calls a UK day.
- Selling speed is the change between two readings of eBay’s sold count, not a nightly figure; before the second reading it is counted (a listing younger than the window) or an average since listing.

**What the page is for**
- Find what UK drop shippers are selling now, prove a supplier sells the identical product, and know the profit before anyone hunts it.
- Selling speed comes from eBay’s own sold count. A listing younger than the window is counted (all it sold, it sold inside the window); otherwise the pace is measured between two readings; until the second reading it is an average since listing — and every row says which of the three it is.
- A rising product with few sellers is the case to act on; a rising product with many is already a price war.
- The outcomes tab is the only honest scorecard: what we approved, and what it actually did.

**What is on it**
- Opportunities · Drop-ship winners (opens first): UK listings that sold 30+ in 15 days or 60+ in 30 days — or are under 30 days old and on that pace (Rising) — from sellers under 50,000 feedback (the Criteria figure), any category, never a product of ours. Shown at once; the Supplier cell says what is known: Same photo, Identical, Close match, Title match only, or “picture search queued”.
- Opportunities · All opportunities: Complete rows only: a UK-located listing, eBay’s sold count read, a supplier read with its price, and nothing we have ever listed or hunted. Rows still waiting for their supplier are counted, never shown.
- Sorting: Every heading of every list on this page sorts on a click and shows an arrow. The first click on Price, Cost, Fees, Ads, Listed, Competitors and Seller goes lowest first; on Sold, Pace, Profit and Score highest first; a second click reverses. On the product lists and on Keywords the whole list is sorted, not only the rows on screen, and the choice is remembered.
- Narrow boxes: Identical supplier · Supplier read · Profit at the bar · Listed in 30 days · Rising · Small seller (under 5,000 feedback) · Under 5,000 competitors · Found this week — each with its count. “Download this list” saves the list as it is sorted and narrowed.
- The detail (click a product): Photo proof (the eBay photo beside each supplier’s photo, with what the match is), the profit sum, what it would earn at other prices, demand day by day, the seller with Watch and Open their shop now, the score part by part, every AliExpress page read.
- New & selling: UK listings first listed in the last 60 days that already sell: 50+ sold, and the promising 10–49 sold. Boxes: drop-ship sellers only · on the winning pace.
- Deep research: A hunter types 8–10 keywords; each is searched on eBay UK, the best 40 listings’ sold counts read, its Terapeak graphs queued and its listings’ suppliers searched first. At least 10 products a keyword where eBay has them, no upper limit.
- Seasons: A countdown to every UK selling date (Valentine’s, Pancake Day, Mother’s Day, Easter, Father’s Day, the summer holidays, back to school, Halloween, Bonfire Night, Black Friday, Christmas, New Year, Ramadan, Eid, Diwali) with the day a listing must be live by, and Chinese New Year as a supplier-closure warning. Then the UK buying year month by month: seven product ranges and about 32 keywords a month, each with its Terapeak figures and graphs and the UK listings that sell, winners marked. The month to hunt is two ahead.
- Keywords: Every keyword with where it came from (a hunter, the season calendar, mined from winners, approved hunts), its competitors and its best score; click boxes for each kind.
- Sellers: The UK sellers under the big-seller ceiling that hold a winner or a rising listing, with their feedback, winners and best products. Watch (their shop is opened every week and their listings are read first), Open shop now (one eBay call), Ignore, or add a seller by name or shop link.
- Watchers: Competitor stock and pace, search-result changes, our own seasonal calendar by category, bundle ideas from our orders.
- Outcomes & KPIs: The hunters’ four KPIs against target, the hunter-to-hunter table, and what our hunted listings went on to sell.
- Management only: My desk and What the AliExpress API adds (Management, Ops Head, Team Lead) and Criteria & weights (Management, Ops Head). A hunter does not see these boxes (owner, 24 December). A hunter’s own revisions and supplier-link requests still reach them: the nav badge, and a strip above the tabs with a button to My hunts, Sourcing or My tasks.
- Sold counts: eBay’s own counter. A listing with options has every option added up (until 24 December only one option was counted). 44 are read each hour: 4 in 10 are second readings, which turn a count into a measured pace; the rest are first readings, drop-ship-size sellers before big stores.
- Merged 19 Dec 2026: Hunting intelligence became tabs on this page; the old address redirects here.

**How the supplier is found — the picture search**
- The reader in Hasib’s signed-in Chrome drops the eBay photo on the camera box of AliExpress’s search bar — AliExpress’s own search by image — and reads the first results.
- Each result’s photo is compared with the eBay photo. Under 12% apart = Same photo: the same picture, so the seller is using the supplier’s own photo. Found by picture in the first 6 places with the titles half alike or more = Identical. Found by picture with the titles a quarter alike, or the photos under 22% apart = Close match (check the options). Found by picture but the titles disagree = a different product: never shown on a row and never copied into a hunt.
- Up to three suppliers are kept for a listing: same-photo ones first, then the established ones (4.3+ rating, 300+ sold). When the picture search finds nothing, the search by words is used and the row says Title match only — a lead, not a proof.
- A supplier that was read by words before 24 December is searched again by picture.
- One search every 10 minutes (faster trips AliExpress’s slider check). Order: shortlisted, drop-ship winners, Deep-research keywords, new listings selling 10+, best scores. A listing handed out three times in a day without an answer waits until tomorrow.
- A slider or robot check is never touched: the lane pauses until Hasib slides it in his Chrome.

**How the profit is worked — the company calculator**
- It is the sum of Tools → Order earning calculator, held to it by a test across every category: the category’s banded final value fee, the per-order fee (10p or 30p up to £10, 40p above), 0.35% regulatory, 20% VAT on all of it; less the supplier cost; less our ad cost per order × 1.2.
- The category comes from the listing’s eBay category, else from its title by the calculator’s own rules, else the first category; the detail says which.
- Ad cost per order = what our own campaigns paid per order in the last 60 days (ex VAT), to the penny; the Criteria figure stands in until 50 orders are held.
- Supplier cost = the price read on AliExpress, or a supplier our team already uses; where none is read yet, an estimate at the median cost share of our approved hunts, and the Cost cell says “estimated”.
- The detail works the sum again in the browser with the calculator’s own function and says whether the two agree; “Open in the calculator” opens it filled in.
- The lists show the total of eBay fees, the ads and the cost to everyone; the fee lines one by one (final value fee, per-order, regulatory, VAT) show to Management and Ops Head only, as on the calculator.

### Product hunting
The 33-column hunt form: everything a hunter must establish before a product can be proposed.

*Who: Hunters · Figures from: The hunt form and the hunter’s own calculator · Checked 22 Dec 2026*

1. **You fill the 33 columns** — The product, the supplier links, the competitor reading, the numbers.
2. **The calculator works out the projected profit** — The hunter’s own, which on a CPC choice is £2 lower than the figure the reviewer will see.
3. **You submit it** — And it joins Hunt approvals.
4. **Does the reviewer accept it?** — The £4 profit principle is one of the reasons to refuse; the system does not test it.
   - Yes → approved
   - No → refused or sent back, with the reason

**Rules**
- Every hunt reaches the backup workbook within about five minutes of being submitted.
- The £4 profit principle is judged by the reviewer, not enforced by the system. A refusal always names its reason.

**The 33 columns exist because**
- Every refusal reason the reviewers use maps to one of them — a blank column is usually the reason a hunt comes back.
- When a CPC type is chosen the hunter’s screen takes £2 off for clicks; the profit saved with the hunt, which the reviewer sees, does not. A CPC hunt therefore looks £2 better to the reviewer.
- Supplier links are part of the hunt, not an afterthought — a main supplier link is required, but the portal does not refuse a dead one: the reviewer must open it.

**The hunt, and its gate**
- The form: 33 columns — the product, the supplier links, the competitor reading, the numbers.
- The calculator: The hunter’s own projected profit, which on a CPC choice is £2 lower than the figure the reviewer sees.
- The gate: A person. The £4 profit principle is a refusal reason the reviewer can choose; the system blocks nothing on profit.
- The backup: Every hunt reaches the backup workbook within about five minutes of being submitted.
- A refusal: Always names its reason.

**Before you decide**
- An AliExpress product already hunted is blocked; only Management can override it, with a note.
- New and Seasonal hunts need every research box except the Temu link; only a Duplicated hunt may be sent with the five core boxes.

### Product hunting 2
The next version of the hunt form, running beside the old one until every figure on it is confirmed.

*Who: Hunters · Figures from: The same hunt store, with automatic filling · Checked 22 Dec 2026*

1. **The boxes fill themselves where they can** — Market history over 30 days, 90 days and 2 years, with the graphs drawn from the Engine.
2. **Every filled box says where its figure came from** — A small source chip under it — so a hunter knows what was found and what they must still establish.
3. **The old page stays untouched until this one is confirmed** — The owner’s instruction: build it separately, run it, and only then retire the previous version. Two forms, one store — nothing is registered twice.

**Rules**
- Same 33 columns, same approvals, same store.
- A filled box is labelled with its source; a blank one is still the hunter’s job.

**Why it runs beside the old form**
- Auto-filled figures must be checked against the source chip before they are trusted.
- Until every parameter is confirmed, the old form remains the one of record — the owner’s instruction.
- Both forms write to the same store, so a hunt submitted here is reviewed in the same queue.

**What is different from the old form**
- Auto-fill: Market history over 30 days, 90 days and 2 years, with graphs drawn by the Engine.
- Source chips: A blue chip under every filled box saying where its figure came from.
- Clear: Empties the auto-filled boxes in one press.
- The same: 33 columns, the same approvals, the same store — nothing is registered twice.
- The old page: Stays untouched until every parameter here is confirmed; only then does the previous version go.

### Send to listers
The second step after approval: choosing who lists an approved product, on which account, with which campaign.

*Who: Management and Ops Head pick and send · Team Lead and Listing Manager look only · Figures from: The approved pile · Checked 22 Dec 2026*

1. **Approval no longer picks a lister** — Approving says the product is good. Nothing else.
2. **Here you choose the account, the campaign type and the lister** — Each approved product is a card with that one form on it.
3. **Send creates the listing task** — And the product moves from Pending send to Sent, showing who holds it and how it is going.
4. **At UK midnight every lister is topped up to eleven** — From this same approved pile, so nobody runs dry overnight.

**Rules**
- Two sections only: Pending send and Sent.
- The owner’s picks stay on the card, so a product keeps its chosen account and lister until it is sent.
- Profit figures ride on the card only for the roles the server lets see them.

**Choosing an account and a lister**
- The account decides whose books, whose fees and whose standards carry it — it is not a cosmetic choice.
- The campaign type decides what the advertising rules will do with it from day 1.
- A lister already at eleven gets nothing from the midnight top-up; it fills whoever is short.
- Items sitting long in Pending send are approved money doing nothing.

**The two sections**
- Pending send: Approved items with no listing task yet — each a card with one form: account · campaign type · lister.
- Sent: Items already handed over, with who holds them and the status.
- Approval itself: No longer picks a lister. Approving says the product is good, and nothing else.
- The owner’s picks: Stay on the card, so a product keeps its chosen account and lister until it is sent.
- UK midnight: Every lister is topped up to eleven from this same pile.
- Profit on the card: Rides only for the roles the server lets see it.

**Before you decide**
- If the lister picked on a card is already at eleven, the card waits for the owner; it is not given to somebody else.

### Revisions (hunting)
Hunts sent back for revision, each showing what must be fixed, with one press to reopen it.

*Who: A hunter sees their own · Management, Ops Head and Team Lead see everyone’s · Figures from: The hunt store · Checked 22 Dec 2026*

1. **A reviewer marks a hunt Revision required** — With the reason.
2. **It lands on this list** — Before this page existed those hunts had no home — one hunter had seven stuck behind a button nobody looked at.
3. **One press reopens it in the hunt form** — With the reason in front of them.
4. **The page hands off; it does not save** — The revision itself is saved by the hunt form, so there is one place where a hunt is written.

**Rules**
- A revision is never a quiet rejection — it carries the reason and a way back in.
- Management reads it as an oversight list: who is stuck, and on what.

**Reading it as a manager**
- A hunter with several stuck is usually missing one specific skill — read the reasons together, not one by one.
- A revision with no movement for days is the same as a refusal, but nobody has said so.

**How it works**
- What lands here: Hunts a reviewer marked Revision required, each with the reason to fix.
- One press: Revise opens it straight in the hunting form, reason in hand.
- A hunter sees: Their own. Management, Ops Head and Team Lead see everyone’s.
- Saving: Done by the hunt form — this page hands off, so there is one place where a hunt is written.

**Why it exists**
- Before this page, REVISION REQUIRED hunts had no home — only a button buried in My hunts, so one hunter had seven stuck where nobody could see them.
- Each row shows the reason to fix and a one-press Revise that opens it straight in the hunting form.
- A hunter sees their own; Management, Ops Head and Team Lead see everyone’s as an oversight worklist.
- The page hands off and does not save — the revision itself is written by the hunt form, so there is one place where a hunt is saved.

**Before you decide**
- It also lists requests a lister raised while listing an approved product; those hunts stay approved and are not back in the approval queue.

### Hunt records
The whole hunting history in three tabs by outcome: approved, not approved, still pending.

*Who: Every hunter, and the leads · Figures from: The hunting database · Checked 22 Dec 2026*

1. **The newest 400 hunts of each outcome, newest first** — Older ones stay in the database but are not listed here, so an empty search does not prove a product was never hunted.
2. **A hunter reads the rejections before hunting again** — That is the point of the page: the reasons are the training.
3. **Read-only** — Decisions are still made on Hunt approvals. This page decides nothing.

**Rules**
- Three tabs: Approved · Not approved · Pending approval.
- Profit and personal fields are stripped per role by the server, not hidden by the page.

**Using it well**
- Read the not approved tab before hunting — the reasons are the training.
- Check whether a product was refused before; re-submitting a refused product is the commonest waste in hunting.

**The three tabs**
- Approved: What cleared the gate.
- Not approved: With every rejection reason — which is the training.
- Pending approval: Still in the pipeline.
- Order: Newest first. Each tab loads its newest 400 hunts; older ones are kept but not shown, and the search box searches only what is loaded.
- Read-only: Reviewers still decide on Hunt approvals; this page decides nothing.
- Profit and personal fields: Stripped per role by the server.

### Idea box
Anybody in the company can put a product idea forward, and it is kept.

*Who: Everyone may send · hunters and Management move it along · Figures from: The idea store · Checked 22 Dec 2026*

1. **Anyone sends an idea** — Every approved person has the box.
2. **The author is credited and the record is permanent** — An idea is never anonymous and never deleted.
3. **It moves through its states** — New → picked up → hunted, or not now.

**Rules**
- Everyone can send one — not only hunters.
- The record is permanent and the author is credited; the sender is told whenever its state changes.

**Why it is kept permanently**
- An idea refused today can be right in three months — the record is what makes that possible.
- The author is credited, which is the whole reason people keep sending them.

**How an idea travels**
- Who may send one: Every approved person — not only hunters.
- The record: Permanent, and the author is credited.
- The states: NEW → PICKED UP → HUNTED, or NOT NOW.
- If it gets built: The person who sent it is notified every time its state changes, and a leaderboard counts ideas sent and hunted.

**Before you decide**
- Hunters, the Team Lead and Management see every idea; everybody else sees only their own.

## Customer service

### eBay Live Customer Service
Every buyer message on every account, with the whole conversation, the reply the system would send, and the reply the team actually sent.

*Who: Management, Ops Head, Team Lead, CS — all of them in full · Figures from: eBay’s own messaging API, every account, every 2 to 30 minutes · Checked 22 Dec 2026*

1. **Every 15 minutes every account’s inbox is read** — And the Engine’s live watch re-reads all accounts in between, every 2 to 30 minutes as eBay’s allowance permits.
2. **Each message is sorted into a kind** — Where is my order · proof of delivery · fault · damage · wrong item · not as described · return · cancel · before the sale · after the sale · invoice · feedback · acknowledgement · other.
3. **Two or three replies are drafted** — In the house style of the team’s own CS playbook. The system never sends one on its own unless a rule for that kind has been switched on.
4. **You press Approve and send** — One confirmation, then it goes through the Engine to eBay. Or Ignore for now — the case is set aside and comes back by itself when the conversation grows.
5. **Is it a not-delivered case?** — Those carry a refund option — only Management or the Team Lead can press it.
   - Courier confirms lost → the one message offering replacement or refund
   - Buyer has an open case → held out of sending, in red
6. **Every draft passes the guards** — The policy gate, the silence and thank-you guards and the says-delivered courier claim run on each draft as it is written. The escalation to eBay is the one with an hour: 00:01 UK, on the requests a person queued.

**Rules the team never breaks**
- A closed return is not a refund — the order’s own refund record is the truth.
- A case marked red as not delivered always gets a refund option, pressed by Management or the Team Lead, never automatically.
- A row the sheet no longer says is approved is taken out of Send and marked disapproved.

**How the board reads**
- Kind → account → the cases, with the replies, each number opening its own list.
- Three charts — by day, by kind, how the team answers — and every bar is a filter.
- Refund and cancellation boxes show the order earning (sold minus eBay fees), and the month pills reconcile against the refunds ledger.

**Judging a case before you answer**
- Read the order first, not the message: the tracking, the day it was bought, what it earned. The card carries all three.
- Not received → the courier decides the answer. Moving = wait, honestly dated. Courier confirms it lost = replacement or refund, in one message. Day 11 with no delivery is late, not yet lost.
- Item not as described → eBay funds nothing; the earning on the card is what the decision costs.
- Damaged → ask for a photo before promising anything; it is also the supplier evidence.
- A case the buyer escalated is on eBay’s clock, not ours — at 00:01 UK the Engine asks eBay to step in only on not-received requests that Management or the Team Lead has queued.

**What is never done here**
- Never promise a date the tracking does not support. A missed promise turns a slow parcel into a defect.
- Never refund and replace for the same case without saying so plainly — that is paying twice.
- Never close a case by apology alone: the money question stays open until somebody answers it.
- Use the boxes on the case. Replacement puts a pink row in the order book. Refund files a row on the Midnight sheet and the RETURNS sheet, but sends no money: that needs approval and then Send.

**The overnight queue**
- Every 15 minutes: The office responder collects messages and drafts the replies.
- Between those: The Engine re-reads every account’s inbox every 2 to 30 minutes, as eBay’s allowance permits, and no faster than every 10 minutes between midnight and 06:00 UK.
- 00:01 UK: Queued item-not-received requests are escalated to eBay once eBay opens the step-in. Later ones go at 01:01 to 05:01.
- Every draft: Passes the policy gate, the silence and thank-you guards and the says-delivered courier claim as it is written — not at a fixed hour.
- Sending: A reply goes to eBay when you press Send. Approved refunds answer the screen at once and then run in the background, so check the box for the final result. Each is claimed first, so it is not sent twice.

**The kinds a message is sorted into**
- Where is my order · proof of delivery · fault · damage · wrong item · not as described · return · cancel · before the sale · after the sale · invoice · feedback · acknowledgement · other.

**Rules nobody breaks**
- A closed return is not a refund — the order’s own refund record is the truth.
- A case marked red as not delivered always carries a refund option. Only Management or the Team Lead can press it; it is never automatic.
- A row the sheet no longer says is approved is taken out of Send and marked disapproved.
- A row the buyer’s own open case blocks is held out of Send and shown red.
- Refund and cancellation boxes show the order earning (sold minus eBay fees); accepted cancellations are painted orange.
- Courier-confirmed lost in transit gets the one message naming replacement or refund.

**Before you decide**
- Buyer cancellations are decided by the Engine at UK midnight (its live switch was on when read on 22 December): not yet ordered on AliExpress = accepted, with at most 2 a day per account; already ordered = declined and the buyer told. A request close to eBay’s deadline is decided at once, even over the 2.
- No refund leaves by itself. A row approved on the Midnight sheet waits in the refund box, rebuilt every hour, until Management or the Team Lead presses Send.

### Customer service desk
What eBay says right now: every open case, return and not-received, with its respond-by clock.

*Who: CS, Management, Ops Head · Figures from: eBay direct — post-order, trading and analytics · Checked 22 Dec 2026*

1. **Every open case is read from eBay** — With the clock eBay itself is counting down.
2. **Unanswered buyer messages sit beside them** — So nothing is waiting unseen.
3. **eBay’s own seller-standards verdict is shown** — Their judgement of the account, in their words.
4. **Listing violations are printed verbatim** — Never paraphrased — a reworded policy notice is a policy notice you cannot act on.

**Rules**
- This desk answers “what does eBay say right now”. The sheet-driven CS screens keep the human workflow.
- Roles are enforced on the server, not on the screen.

**What it settles**
- Who answered: Not shown here. A reply pressed here is only recorded while the desk is in test mode; the buyer does not get it.
- What it cost: Not shown per case. The desk shows refund totals for today, this month and last month only.
- Whether it is closed: eBay’s own status decides: a case eBay calls closed leaves this desk.

**What eBay is asked, live**
- Open cases: Every case, return and item-not-received, with the respond-by clock eBay itself is counting.
- Messages: Unanswered buyer messages, so nothing waits unseen.
- Seller standards: eBay’s own verdict on the account, in their words.
- Violations: Printed verbatim — a reworded policy notice is one you cannot act on.
- Who may open it: CS plus Management and Ops Head, enforced server-side.

**How it differs from the other CS screens**
- This desk answers “what does eBay say right now”. The sheet-driven screens keep the human workflow.

**Before you decide**
- Reply and Refund on this desk are in test mode (read 22 December): the press is recorded, but nothing goes to eBay and no money moves. Do the real one on eBay, or through the refund box on the Customer service page. If they are armed later, Refund sends a full refund with no approval step.
- Formal cases, where eBay has stepped in, cannot be answered or refunded here; do those on eBay.

### CS signals
What the customer-service feed wants somebody to look at today, pinned until it is acknowledged.

*Who: CS, Team Lead, Management · Figures from: The signals feed · Checked 22 Dec 2026*

1. **A signal is raised and pinned above everything** — Returns, cases, anything that has moved far enough to need eyes.
2. **You acknowledge it with a comment and it comes down** — For you, not for everybody. A signal nobody answers also drops off after about four days, so a quiet board is not proof that it was handled.
3. **Money rows are sent only to roles cleared for money** — A lister receives the same returns card with counts and reasons and no money keys at all, and the card is built so those rows are absent rather than empty.

**Rules**
- A signal is meant to be the loudest thing on the screen, so it sits above the greeting.
- Where the listing number is unknown the signal carries the title, shown as a title.

**What a rising signal means**
- Many not-received on one product → a route or a supplier problem, not a CS problem.
- Many not-as-described on one product → the listing is overselling it; fix the listing.
- A spike on one account → check that account’s dispatch and tracking before blaming the market.

**How a signal behaves**
- Where it sits: Above the greeting — signals are meant to be the loudest thing on a screen.
- How it leaves: When that person acknowledges it with a comment, or by itself after about four days even if nobody did.
- Money rows: Only to profit-cleared roles; a lister gets the returns card with counts and reasons and no money keys at all, laid out so those rows are absent rather than empty.
- An unknown item: Carries the listing’s title and is shown as a title.

### CS Reply desk
The team’s own reply playbook as a live desk — eighty scenarios, each with the message to send.

*Who: CS, Team Lead, Management, Ops Head · Figures from: The playbook, kept in the Engine and editable in the portal · Checked 22 Dec 2026*

1. **You find the scenario** — The playbook is the team’s own, word for word.
2. **You copy the reply** — And every copy is logged, so what the team actually uses is visible rather than assumed.
3. **Management, the Ops Head and the Team Lead can edit the playbook in the portal** — It is not frozen in a document somebody has to re-upload.
4. **The same playbook is the house style of every drafted reply** — The overnight customer-service drafts are written in it, so the automatic and the human answers sound like one company.

**The three desks**
- CS Reply — 80 scenarios, the everyday answers.
- Defense — 69 scenarios, the staged appeals against eBay, with tips.
- AliExpress recovery — 39 scenarios and the per-order recovery trackers.

**Rules**
- Money on these desks is operational — eBay refunds, AliExpress recoveries — and is labelled as such. The book’s profit stays on the Sales analysis pages.
- Every copy is logged, which is what makes usage a live dashboard instead of a guess.

**House style, from the team’s own playbook**
- Open with Hello, — never a first name taken from the eBay handle.
- Say the thing plainly, then say what happens next, then say when.
- One message does one job. A message offering two outcomes gets neither.
- A courier-confirmed loss gets the single message naming replacement or refund — that is the policy wording and it is not improvised.

**The three desks**
- CS Reply: v1.7 — 80 scenarios, the everyday answers.
- Defense: v1.8 — 69 scenarios, staged appeal flows with tips.
- AliExpress recovery: v1.2 — 39 scenarios plus per-order recovery trackers.

**Rules**
- The playbooks are the team’s own, word for word, and Management, the Ops Head and the Team Lead edit them in the portal — they are not frozen in a document somebody has to re-upload.
- Every copy is logged, which is what makes usage a live dashboard instead of a guess.
- Money on these desks is operational — eBay refunds, AliExpress recoveries — and is labelled so; book profit stays on the Sales analysis pages.
- The same playbook is the house style of every drafted reply overnight, so the automatic and the human answers sound like one company.

### Defense desk
How we answer eBay when eBay is the one asking: sixty-nine scenarios with their staged appeals.

*Who: CS, Team Lead, Management, Ops Head · Figures from: The defense playbook, in the Engine · Checked 22 Dec 2026*

1. **You find the situation** — A defect, a case decided against us, a policy notice.
2. **The appeal comes in stages** — Each with its own wording, because an appeal that skips a stage is usually refused.
3. **You send it and record it** — The copy is logged like every other.

**Rules**
- 69 scenarios, staged — the order matters.
- The wording is the team’s own and is edited in the portal, by Management, the Ops Head or the Team Lead.

**Defending without lying**
- Evidence first: the tracking, the listing wording, the photo the buyer sent.
- If we are wrong, pay quickly — a defended case we lose costs more than the refund did.
- Never argue a delivery that the tracking does not actually show.

**What it covers**
- Scenarios: 69, each with its own wording.
- Staged: An appeal that skips a stage is usually refused — so the order matters.
- When to use it: A defect, a case decided against us, a policy notice.
- Edited by: Management, the Ops Head and the Team Lead, in the portal. Every copy is logged.

### AliExpress recovery
Getting the money back from the supplier when an order goes wrong — with a tracker per order.

*Who: CS, Order Processors, Team Lead, Management, Ops Head · Figures from: The recovery playbook plus the live order truth · Checked 22 Dec 2026*

1. **An order goes wrong** — Lost, broken, never sent, wrong item.
2. **You open the matching scenario** — Thirty-nine of them, each with what to say to the supplier.
3. **A tracker is kept per order** — Fed by the live order truth, so recovery is followed to its end rather than opened and forgotten.

**Rules**
- 39 scenarios and a tracker per order.
- Recoveries are operational money, labelled as such and kept out of the profit books.

**When it is worth claiming**
- The supplier sent the wrong item, nothing, or a broken one — with the evidence we already took for the buyer.
- Claim on the AliExpress order, not on the eBay case; they are separate clocks.
- Recovery never delays the buyer: the buyer is made right first, and the claim runs behind it.

**What it covers**
- Scenarios: 39 — lost, broken, never sent, wrong item.
- The tracker: One per order, fed by the live order truth, so a recovery is followed to its end rather than opened and forgotten.
- The money: Operational, labelled as such, and kept out of the profit books.

**Before you decide**
- Refunded orders of the last 60 days with an AliExpress order number and no tracker are offered as candidates, biggest refund first; a tracker is opened by a person, not automatically.

### Returns & INAD
The nineteen-column returns and refunds case, and the live feed of what is coming back.

*Who: CS, Management, Ops Head · Figures from: The returns workbook and the live central data · Checked 22 Dec 2026*

1. **A case is opened on the row** — In the workbook’s own nineteen columns.
2. **The live data is read beside it** — So the case is costed against what the order actually was, not against a memory of it.
3. **The sheet’s spellings are the vocabulary** — Its own headings and dropdowns are used exactly as the team wrote them — misspellings included — because correcting them here would stop matching the sheet the team reads.
4. **The “email” column is not a buyer’s address** — It names the purchasing account that paid, and is labelled that way. It is never presented as buyer contact.

**Rules**
- Every return also lands on its account’s tab of the month’s returns workbook.
- A closed return is not a refund — the order’s own refund record is the truth.
- The cost is spelled one way on the case tab and another on the main sheet; the page reads one and writes the other on purpose.

**What decides the money**
- Who pays the postage: Our fault — we do. Buyer changed their mind — they do, if the listing says so.
- Is it worth having back: Often it is not: a low-value item costs more to return than to write off.
- When the refund lands: As soon as it is accepted — and it must be written into the books the same day.
- Where it is recorded: The month’s RETURNS workbook, that account’s tab, through the one bridge.

**The vocabulary — kept exactly as the team writes it**
- The case tab: 19 columns, ALL CAPS, including “E-BEY ORDER NUMBER”.
- Its dropdowns: Carry “ITEM NOT RECIEVED” and “ACCPETED” — those spellings are the vocabulary and are never corrected here.
- Header echo: Every dropdown repeats its own header as the first option — a Sheets export artefact, a prompt, not a value — so it is dropped from each list.
- The “EMAIL” column: Not a buyer address. It names the purchasing account that paid, and is labelled that way.
- The cost: Spelled “ALI EXPRESS COST” on the case tab and “Aliexpress Cost” on the Central Main Sheet — the page reads one and writes the other, deliberately.

**Rules**
- Every return also lands on its account’s tab of the month’s returns workbook — one lock per request, taken one at a time.
- A closed return is not a refund: the order’s own refund record is the truth.

### Refunds
Two things on one page: the request trail for a refund, and every refund eBay actually paid back.

*Who: CS applies · Management approves · a handler records · Figures from: The request store and eBay’s own finances feed · Checked 22 Dec 2026*

1. **A CS agent applies** — The order, the amount, the reason, a comment.
2. **Management approves or rejects** — A rejection needs a reason, and the amount can be changed on approval.
3. **An approval becomes the handler’s task by itself** — Nobody has to remember to pass it on.
4. **The handler records the eBay refund** — Which completes the task.
5. **The money half shows what eBay really paid back** — Date to date, account to account, this month against last, with the history of each one — read from eBay, not from the request list.

**Rules**
- Apply → approve → record. Three steps, but the system does not insist on three people.
- The money half is eBay’s own record, so a refund somebody forgot to record still appears.
- Refunds more than six days after the sale used to be missed entirely — the books now walk 120 days every hour to catch them.

**Judging a refund**
- Read the order earning, not the sale price — that is what the refund actually costs us.
- A partial refund keeps the sale and the feedback; a full one usually loses both. Choose deliberately.
- Refunds land late: the books missed every refund more than six days after sale until 16 December, which hid 1,095 refunds and £10,108 since June.
- The 120-day walk exists because a refund can arrive months after the sale — so a closed month can still move.

**The two halves**
- Apply: CS, Team Lead, an Order Processor or Management: order, amount, reason, comment.
- Approve: Management or the Ops Head, who may change the amount. This covers requests made on this page only.
- Record: The approval becomes the handler’s task by itself; recording the eBay refund completes it.
- The money half: Every refund eBay actually paid back: date to date, account to account, this month against last, with each one’s history.
- Why both: The money half is eBay’s own record, so a refund somebody forgot to record still appears.

**The fix of 16 December 2026**
- The books used to miss every refund more than six days after the sale — 1,095 of them, £10,108 since June — and counted the fee credit twice.
- Now an hourly 120-day walk with explicit end dates (90-day cap) catches them; all 56 months were re-verified.

**Before you decide**
- Recording a refund here does not send money: the handler refunds on eBay first, then records it. The task has a 24-hour deadline.

### Inbox
The staff inbox — messages between two people in the company.

*Who: Everyone · Figures from: The Engine’s message store · Checked 22 Dec 2026*

1. **You write and send** — The message appears at once and is confirmed behind the scenes.
2. **New messages arrive without a reload** — Checked every thirty seconds, thirty messages to a page — the page never reloads itself under you.
3. **A thread is readable by its two participants only** — Enforced on the server, not by hiding it on the screen.

**Rules**
- Two participants, and nobody else — including people who can open every other page.
- Messages are kept; an inbox is a record, not a chat that scrolls away.

**What to do with a message**
- Answer, or turn it into a case — never leave it read and unanswered.
- A pre-sale question answered quickly is the cheapest sale there is.
- Silence over the threshold is itself a signal, and the CS page raises it.

**How it behaves**
- Sending: Appears at once and is confirmed behind the scenes — no full reloads, ever.
- New messages: Checked every 30 seconds, 30 messages to a page.
- Who can read a thread: Its two participants, and nobody else — including people who can open every other page. Enforced on the server.
- Kept: An inbox is a record, not a chat that scrolls away.

### Feedback
Every account’s feedback score, how today, yesterday and the last thirty days went, and the full text of every negative.

*Who: CS, Team Lead, Management, Ops Head · Figures from: eBay’s own feedback · Checked 22 Dec 2026*

1. **Each account’s card is read from eBay** — Score and positive percentage, as the Seller Hub shows them.
2. **Positive, neutral and negative are counted** — Today, yesterday, and over thirty days.
3. **A negative letters Management and CS at the next hourly read** — Before anybody opens this page — the page is where you then read the whole thing.
4. **You read the detail and answer it** — A negative is a case, not a statistic.

**Rules**
- Negatives are letter-ed within the hour. A feedback the buyer changes later is letter-ed to Management too.
- The full text of every negative is kept — the score alone never tells you what to fix.

**Acting on a bad one**
- Read it against the order: late, broken, or not as described each need a different answer.
- A revision request is asked once, politely, after the problem is actually fixed — not before.
- Repeated bad feedback on one product is a product decision, not a CS one.

**What it shows**
- Each account’s card: Score and positive percentage, as the Seller Hub shows them.
- Counts: Positive, neutral and negative for today · yesterday · 30 days.
- Every negative: In full — the score alone never tells you what to fix.
- On arrival: eBay is read once an hour, at ten to. A new negative letters Management and CS then, so it can be up to an hour old.

## Library

### All instructions (this page)
The page you are reading: every rule the portal runs, page by page, as a workflow and as bullet points.

*Who: Everyone · Figures from: Written from the code itself, and kept in step with it by law · Checked 22 Dec 2026*

1. **You press a department, then a page’s box** — Its rules open below the boxes, from the plain idea at the top to the detail at the bottom. Press the box again, or Close, to put them away.
2. **Nothing here is fetched** — The page holds its own content, so it opens instantly and still reads when every feed is down.
3. **Every entry carries the day it was last checked** — Against the running system — not against anybody’s memory.
4. **It is kept current by law, not by memory** — The repository’s own standing rules say that when a rule, a timing, a threshold or a page changes, the matching entry here changes in the same commit. A rule that runs and is not written here is a rule nobody can follow.

**How to use it**
- Reading a page for the first time? Workflow. Checking one fact? Bullet points. Learning a page properly? Both.
- A question in the workflow shows its outcomes as two chips — that is the decision, written out.

**How it stays true**
- Every entry was written from the code, the Engine’s own constants and the operations handbook — never from memory.
- A new page gets a new entry; a page that is deleted loses its one.

**How to keep it true**
- When a rule, a timing, a threshold or a job’s slot changes, its entry here changes in the same commit, and the checked date moves to the day it was re-read.
- A new page gets a new entry, in SECTIONS and in its department — or it will not appear in the index.
- Nothing here is written from memory: every entry was read off the running system.

**How to read it**
- Workflow: Reading a page for the first time — follow the line, station by station.
- Bullet points: Checking one fact in a hurry.
- Both: Learning a page properly — the line on the left, the rules on the right.
- The detail sheet: Under either: the numbers, the timings, the exact words, and what catches people out.
- The search: Reads every rule on every page and gives back the sentence it found, with the word lit.

**How it stays true**
- Every entry was written from the code, the Engine’s own constants and the operations handbook — never from memory.
- Each carries the day it was last checked against the running system.
- The repository’s standing law: a change to a rule, a timing, a threshold or a page changes its entry in the same commit.
- A new page gets a new entry and a place in its department; a deleted page loses its one.

### Tools
The company’s own tools, opened safely inside the portal.

*Who: Whoever the server lets open each one · Figures from: The tools are served inside the authenticated answer · Checked 22 Dec 2026*

1. **The server decides which tools you may open** — A tool your role may not use is left out of the list rather than shown greyed — you never see a door you cannot walk through.
2. **You open one and it runs in the page** — Inside a frame, in the portal.
3. **The page knows no address** — No file id, no link, no path — the tool itself arrives inside the authenticated answer and is written straight into the frame, so nothing can be opened from outside the portal.

**Rules**
- A tool you may not open does not appear.
- Each card’s description is the tool’s own words, even where the tool calls itself something different from what the company calls it.

**Before using one**
- Know what the tool writes and where — a tool that writes to a sheet is a change, not a lookup.
- If a tool and a page disagree, the page that owns the data is right.

**How it is kept safe**
- Who may open what: The server decides. A tool your role may not use is left out of the list, not shown greyed.
- Where the tool lives: Inside the authenticated answer — the page knows no file id, no link and no path, so nothing can be opened from outside the portal.
- The descriptions: Each card’s line is the tool’s own strapline, even where the tool calls itself something different from what the company calls it.

### Rules & SOPs
The company’s living law — the rules Management writes for people to follow.

*Who: Everyone reads · Management publishes · Figures from: Published in the portal · Checked 22 Dec 2026*

1. **Management writes or changes a rule** — It is delivered at once to the department it was written for, or to everybody if it is marked for all.
2. **Everybody reads it here** — One place, so nobody is following a version from a chat message.
3. **This is the company’s law, not the system’s** — What people must do. All instructions — the page you are reading — is what the system does. The two sit side by side in the Library on purpose.

**The difference, in one line**
- Rules & SOPs = how we work. All instructions = how the portal works.
- The rota lives on the same file, for Management and the Ops Head.

**How to use it**
- This page is the written policy; All instructions is what the system actually does. Where they differ, say so — one of the two is out of date.
- A rule nobody can find is a rule nobody follows: if you had to ask, it belongs here.

**The difference, in one line**
- Rules & SOPs: How we work — the company’s law, written by Management.
- All instructions: How the portal works — this page.
- Why they sit together: Both are in the Library, so a person looking for “the rule” finds the right kind.
- The rota: Lives on the same file, for Management and the Ops Head.

## Extras

### Extras · Live listings
What left the Business overview: the live-listings table and the settled-days sales split.

*Who: Management and Ops Head · Figures from: The same feeds the Business overview uses · Checked 22 Dec 2026*

1. **Sections that outgrew the overview moved here** — On the owner’s instruction, under an Extras heading at the end of the sidebar.
2. **The pages themselves were not changed** — They are the same screens, in a quieter place — and every one stays reachable by its own address.
3. **Only Management and the Ops Head see the move** — Staff keep each page inside its own department until the owner retires it.

**Rules**
- Moving a page to Extras changes nothing about the page.
- Hidden from a sidebar has never meant blocked — a direct link still opens it for anyone whose role may see it.

**What it is good for**
- A quick live count of what is actually listed, per account, without opening Seller Hub.
- A sudden fall in live listings is an account problem, not a sales problem — check it here first.

**What moved, and what did not**
- What moved: The live-listings table and the settled-days sales split — the sections that outgrew the Business overview.
- When: 21 November 2026, on the owner’s instruction, under an Extras heading at the end of the sidebar.
- The pages themselves: Unchanged, and every one stays reachable by its own address.
- Who sees the move: Management and the Ops Head only — staff keep each page inside its department until the owner retires it.

## Behind it all

### The clock behind everything
What the system does by itself, and when. Every one of these runs whether anybody is logged in or not.

*Who: Nobody presses these · Figures from: The Engine’s own timetable · Checked 22 Dec 2026*

1. **Every 2 minutes** — The advertising sampler takes a reading · each account’s eBay inbox is checked · the order costs refresh · a pressed refund still waiting is finished.
2. **Every 5 minutes** — Orders, ad data and open cases are synced · the live traffic sample is taken · parcels are traced · the advertising rules tick.
3. **Every 15 minutes** — The books are mirrored to the Engine · ended listings marked · ad items re-read · supplier links watched · the peak switch runs one minute past each quarter.
4. **Every hour** — :20 the roll-ups and the traffic quota · :30 revision watch and the unprocessed-order chase · :32 supplier fill · :37 the hourly advertising rule · :40 listings and traffic · :50 marketing, feedback and alerts.
5. **Overnight** — 21:59 the advertising night pause · 23:30 the day boundary · 00:01 customer-service escalation · 00:05 the resume and new-listing campaigns · 02:10 the validation battery and the backup · 03:00 the buying day turns · 05:20 and 05:55 the advertising analysis · 06:01 everything restored.
6. **Two jobs may write to eBay — and only two** — The advertising sampler and the peak switch. Each has an invocation of its own so a busy slot can never starve it, and neither may act inside the quiet hours 22:00–06:00.

**Why the timings look odd**
- A job that can write to eBay is never put in a crowded slot — if the slot runs out of budget, the write would silently never happen.
- The slot only offers a turn; whether the job takes it depends on the quota eBay states and on the part of the day.
- A missed tick costs nothing: the job compares what it wants with what it believes and puts things right on the next tick, rather than replaying a missed boundary.

**Healing**
- An hourly sentinel re-runs any nightly job gone stale past 26 hours.
- A failed nightly backup letters Management by itself, and the battery rings if no backup stamp lands within 26 hours.

**Why the slots are where they are**
- Nothing heavy in UK daytime: The office is working; the sheets are being written by people.
- 00:01: INR escalations — the first legal minute of the day.
- 02:10: The self-test, after the books have closed and before anybody reads them. Every failed check becomes a letter to Management.
- 06:00: Advertising revisions — the first minute outside quiet hours.
- Midnight UK: The lister top-up to twelve, so desks are full when the day starts.
- 03:00 UK: The buying day turns. What the second shift buys before 03:00 belongs to the day before; after 03:00 it is the new day.

**When a slot is missed**
- A nightly job that has not run in 26 hours is re-run by the sentinel — once.
- If it is still missing, that is a failure, not a delay, and the 02:10 self-test files a letter for it.
- Every decision on this clock is UK time, Europe/London, and that includes what counts as midnight.

**Every two minutes**
- The advertising sampler: Takes a reading of every watched listing.
- Customer service: Each account’s eBay inbox is checked; a pressed refund still waiting is finished.
- Order costs: Refreshed on the Order processing board.

**Every five and fifteen minutes**
- Every 5 minutes: Orders, ad data and open cases synced · the CPC audit · the tracking board warmed.
- At :04, :09, :14…: Parcels traced · live traffic sampled · the advertising pages warmed.
- Every 15 minutes: Reports relayed to the sheets · ended listings marked · violations · sleep watch · tracking backfill · supplier links · go-live fill · hunt sourcing fill.
- At :01 past each quarter: The advertising peak switch.

**Every hour**
- :00: Peak plan · lister top-up · finances · customer service · returns sheet feed · stock · late deliveries · standards.
- :20: Roll-ups and the traffic quota.
- :30: Revision watch · standards · the unprocessed-order chase · the CS refund box.
- :32 · :33: Supplier fill and the no-supplier scan · alert acknowledgements, the uncampaigned digest and the dark-account watch.
- :37 · :40: The hourly advertising rule · listings and traffic from eBay.
- :50: Marketing · feedback · alerts · policy scan.

**Overnight**
- 21:59: Advertising night pause — state stored first.
- 23:30: The advertising day boundary.
- 00:01 · 00:05: Customer-service escalation · the resume and the new-listing campaigns.
- 02:10: Roll-ups, the backup job, the ad reports, seller standards, the self-test and the security sweep.
- 03:00: The buying day turns; order costs then refresh every 10 minutes until 09:00.
- 05:20 · 05:55: Advertising truth, profiles, forecast, report and ROAS · decisions, carry, analyst and apply.
- 06:01: Everything restored exactly as it was at 21:59.

**Why the timings look odd**
- Only two jobs may write to eBay — the advertising sampler and the peak switch — and each has an invocation of its own so a busy slot cannot starve it.
- A slot only offers a turn; whether the job takes it depends on eBay’s stated quota and the part of the day.
- A missed tick costs nothing: a job compares what it wants with what it believes and puts things right next time, rather than replaying a missed boundary.

# Part I — The sheet contract

## Google Sheet contract — what the portal actually reads and writes

**Generated 25 Aug 2026 by reading the portal source, then adversarially re-checked by a second pass.**
Every header below is copied **verbatim** from the code, including the deliberate misspellings and
trailing spaces your sheets already use. Reproduce them exactly — the portal matches on these strings.

> Rebuilding a sheet? Keep these headers identical and the portal connects with no code change.

---

### 1. Order Processing workbook

*One per account. Day tabs are where processors work.*

#### Tab names

- CONFIRMED — '<day> <MonthName>', day NOT zero-padded, full English month name (e.g. '1 July', '8 August'). Orders.gs:179 const out = [p.d + ' ' + month]; month from ORDERS_MONTH_NAMES, Orders.gs:33-34 (verbatim: 'January','February','March','April','May','June','July','August','September','October',
- CONFIRMED — '<day-1>-<day> <MonthName>' (e.g. '24-25 August'). Orders.gs:180 if (p.d > 1) out.push((p.d - 1) + '-' + p.d + ' ' + month); Only when p.d > 1.
- CONFIRMED — '<day>-<day+1> <MonthName>' (e.g. '25-26 August'). Orders.gs:181 if (p.d < ordersMonthDays_(p.y, p.m)) out.push(p.d + '-' + (p.d + 1) + ' ' + month); Only when the day is not the month's last (ordersMonthDays_, Orders.gs:161). Live combined tabs named verbatim: '5-6 JULY' and '12-13 July
- CORRECTED — a combined tab is offered as a candidate for BOTH of its days, so the claim's 'this date is the SECOND day' / 'this date is the FIRST day' is a property of the CONSUMER, not the generator. ordersComputeDashboard_ dedupes with seenTabs (Orders.gs:746 if (seenTabs[read.tab]) continue; // a
- CONFIRMED — matching is NORMALIZED, not literal. SheetBridge.gs:37 return String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); applied to tab names by ordersTabIsCandidate_ (Orders.gs:188-195). So '5-6 JULY' == '5 6 july' == '5 / 6 July' == '5-6 July ' all match candidate '5-6 July'.
- CORRECTED (missed non-match) — the claim's list of non-matching spellings is right ('25th August','August 25','25 Aug','25.8' all fail) but INCOMPLETE: a ZERO-PADDED tab also fails. Candidates are built from a Number (Orders.gs:179), so '01 July' normalizes to '01 july' and never equals candidate '1

#### Columns

| Header (exact) | Portal | Purpose |
|---|---|---|
| `Order number` | READ ONLY — never a write target; it i | eBay's order number, live column B, lowercase 'n'. ORDERS_ROW_FIELDS entry Orders.gs:61 { key: 'Order number', exact: ['Order number'], ordinal: 0 },  |
| `Order Number` | READ + WRITE | AliExpress order number, live column M, capital 'N'. Orders.gs:71 { key: 'Order Number', exact: ['Order Number'], ordinal: 1 }, On the write whitelist |
| `Cost` | READ + WRITE | Live column L, a float in every live tab. Orders.gs:70 { key: 'Cost', exact: ['Cost ', 'Cost'] }, — note the TRAILING-SPACE variant is first. Whitelis |
| `Tracking number` | READ + WRITE | Whitelisted Orders.gs:46 / Engine.gs:81. Written by actionRecordTracking_ (Orders.gs:514) and by the Worker's eBay tracking push (engine/worker.js:484 |
| `Email` | READ + WRITE (PII-gated on read) | CORRECTION TO ANY 'buyer email' READING: live column O is the PURCHASING ACCOUNT, not an email address — Orders.gs:661-662 names the real values 'mrha |
| `Delivery Status` | READ + WRITE | Live column P. Orders.gs:74. Whitelisted Orders.gs:46 / Engine.gs:81. Value must be one of ORDERS_DELIVERY_STATUS verbatim (Orders.gs:92-93): 'Pending |
| `New Ali Link` | READ + WRITE — but NOT present on ever | Orders.gs:67 { key: 'New Ali Link', exact: ['New Ali Link'] }, Whitelisted Orders.gs:46 / Engine.gs:81. Written at Orders.gs:498 (must be http/https,  |
| `Ali Express Link` | READ ONLY | Orders.gs:66 { key: 'Ali Express Link', exact: ['Ali Express Link ', 'Ali Express Link'] }, — trailing-space variant first. In the header hints (Order |
| `Image Link` | READ ONLY | Orders.gs:60 { key: 'Image Link', exact: ['Image Link ', 'Image Link'] }, — trailing-space variant first. Not in the write whitelist. Distinct from 'M |
| `Item title` | READ ONLY | Orders.gs:62. Header hint Orders.gs:49. Surfaced (truncated to 200 chars) on the dispatch due-list as 'Item' at Orders.gs:777. |
| `Sold for` | READ ONLY | Orders.gs:63. Header hint Orders.gs:49. |
| `Full Address` | READ ONLY, PII-gated | Live column E. Orders.gs:64 { key: 'Full Address', exact: ['Full Address'], pii: true }, Listed in PII_FIELDS (Auth.gs:9). On 7 tabs it holds literal  |
| `Order Earning` | READ ONLY, profit-gated | Orders.gs:65 { key: 'Order Earning', exact: ['Order Earning'], profit: true }, Header hint Orders.gs:49. Listed in PROFIT_FIELDS (Auth.gs:7). Processo |
| `Quantity` | READ ONLY | Orders.gs:68. Header hint Orders.gs:50. One of the two always-emitted TOTALS-row fields (Orders.gs:426). |
| `Variation details` | READ ONLY | Orders.gs:69. Header hint Orders.gs:50. Used to disambiguate when one order number repeats across consecutive rows and the caller must pick a row (Ord |
| `Supplier Link 1` | READ ONLY | Orders.gs:75. The only Supplier Link in the header hints (Orders.gs:51). |
| `Supplier Link 2` | READ ONLY | Orders.gs:76. |
| `Supplier Link 3` | READ ONLY | Orders.gs:77. |
| `Post to name` | READ ONLY, PII-gated | Orders.gs:78, pii: true. In PII_FIELDS (Auth.gs:9). Part of the 7-column Post-to block that floats across 14 different column positions and is absent  |
| `Post to address 1` | READ ONLY, PII-gated | Orders.gs:79, pii: true. PII_FIELDS Auth.gs:9. |
| `Post to address 2` | READ ONLY, PII-gated | Orders.gs:80, pii: true. PII_FIELDS Auth.gs:9. |
| `Post to city` | READ ONLY, PII-gated | Orders.gs:81, pii: true. PII_FIELDS Auth.gs:9. |
| `Post to county` | READ ONLY, PII-gated | Orders.gs:82, pii: true. PII_FIELDS Auth.gs:10. |
| `Post to postcode` | READ ONLY, PII-gated | Orders.gs:83, pii: true. PII_FIELDS Auth.gs:10. |
| `Post to phone` | READ ONLY, PII-gated | Orders.gs:84, pii: true. PII_FIELDS Auth.gs:10. The live column already contains broken '=+44...' formulas, which is why the bridge refuses to write a |
| `col:Q  (unheaded carrier-note column)` | READ ONLY — positional key, not a head | NOT an invented name: the column genuinely has no header, so it survives under the bridge's positional key, spelled 'col:Q' on today's tabs (Orders.gs |

#### Accepted alternate spellings

- 'Cost ' (trailing space) — Orders.gs:70 exact[0]; the whitelist matches it, SheetBridge.gs:572-573.
- 'Image Link ' (trailing space) — Orders.gs:60 exact[0]; SheetBridge.gs:554.
- 'Ali Express Link ' (trailing space) — Orders.gs:66 exact[0]; SheetBridge.gs:552.
- 'INSTRUCTION SHEET' — the correctly-spelled alternate is ALSO blocked alongside the real misspelled live name 'INTRUCTION SHEET' (Orders.gs:39).
- 'Ali Express Link' is the live ALTERNATE for 'New Ali Link' on order books that lack the latter — nbHeaderCols_ returns BOTH columns and each row takes whichever is set (NightBackup.gs:236-242, 270-271, 352-354).
- Header/tab equality is normalized, so every punctuation and case variant of a header is the same column: 'Order' + NBSP + 'Earning' == 'Order Earning' (SheetBridge.gs:542); but typos are matched, never corrected — 'Perfomance' != 'Performan
- NO alternate spelling exists in code for: 'Order number', 'Order Number', 'Item title', 'Sold for', 'Full Address', 'Order Earning', 'New Ali Link', 'Quantity', 'Variation details', 'Tracking number', 'Email', 'Delivery Status', 'Supplier L
- ORDERS_EXPECT_DAY (Orders.gs:49-51) is only a header-row-FINDER hint, not the column contract: it omits 'Image Link', 'New Ali Link', 'Supplier Link 2', 'Supplier Link 3' and the whole Post-to block, and omitting a header there does not mak

#### Gotchas found during verification

- FALSE CITATION — the claim says NightBackup.gs:9-11 states 'TODAY plus 3 days back'. It does not. Lines 9-11 read: the hourly aliSweep reads the day tabs' processor columns (the AliExpress 'Order Number' and 'New Ali Link') and pours them into the Engine. The stale '3 days back' phrase appears ONLY 
- FALSE — 'REPLACEMENT is the only other tab the same order workspace can open'. 'Returns & INAD' (ORDERS_RETURNS_TAB, Orders.gs:37) is opened from the same kind:'order_processing' workbook via the same ordersReadTab_ at Orders.gs:871, with its own 12-column contract ORDERS_RETURNS_COLS (Orders.gs:52-
- FALSE AS STATED — 'STRICT equality is re-asserted; the bridge's loose containment fallback is REJECTED for day tabs'. It is rejected on the Orders path (Orders.gs:393) and on the sheet-walking callers (NightBackup.gs:258/335, Engine.gs:133/187-188), but the Engine/Worker write path bypasses tab reso
- MIS-CITED — 'returned in skippedMissing (Orders.gs:15-16, 464)'. Orders.gs:15-16 is prose comment only and Orders.gs:464 is the filter that removes 'New Ali Link' from the ADVERTISED writable list in the actionTodayOrders_ response. skippedMissing is actually produced at SheetBridge.gs:317-325 (brid
- MISSED ALTERNATE / OVERSTATED — 'New Ali Link' is not merely 'the column REPLACEMENT lacks'. NightBackup.gs:232-235 records that TWO of the four live order books (AZHAR ABRT, Amna Baji) have NO 'New Ali Link' column on their DAY tabs and carry 'Ali Express Link' instead, and NightBackup.gs:239-241 r
- INCOMPLETE — 'read-blocked AND write-blocked' conflates two lists. Only leading-underscore names and ORDERS_SYNC_OWNED (Orders.gs:39) are read-blocked, and only inside ordersReadTab_ (Orders.gs:394-399). BRIDGE_SYNC_OWNED_TABS (SheetBridge.gs:17) is enforced ONLY in bridgeAssertWritableTab_ (SheetBr
- INCOMPLETE — 'which dates are looked for' lists only the two sweeps. Five more consumers compute day-tab candidates: ordersComputeDashboard_ (Orders.gs:731-743, current month plus a sla+6-day tail into the previous month so OVERDUE does not reset on the 1st), pushEngineCosts (Engine.gs:272 with COST
- MISSED NON-MATCH — the claim's 'what does NOT match' list omits the zero-padded form. Candidates come from a Number (Orders.gs:179), so a tab spelled '01 July' normalizes to '01 july' and can never equal candidate '1 july'. Also note the mechanism protecting 'Order number' from being written is the 

---

### 2. Daily Account Report workbook

*One per account. Feeds the daily report screens.*

#### Tab names

- _ALERTS
- 🔔 Notifications
- Notifications
- _LEDGER
- _CONFIG
- ENGINE REPORT

#### Columns

| Header (exact) | Portal | Purpose |
|---|---|---|
| `fingerprint` | READ | _ALERTS tab. Alerts.gs:53 (ALERTS_H_FINGERPRINT); read :311. VERIFIED verbatim. CORRECTION to claim: read cap is 200 chars (:311), not 1000. Also doub |
| `raised_at` | READ | _ALERTS tab. Alerts.gs:54 (ALERTS_H_RAISED); read :320. VERIFIED. Feeds alertsKey_ (:785-787) and the mirror row match (:846). |
| `last_seen` | READ | _ALERTS tab. Alerts.gs:55 (ALERTS_H_LAST_SEEN); read :321. VERIFIED. One of the two columns beyond the seven the spec names (file header comment :11). |
| `severity` | READ | _ALERTS tab. Alerts.gs:56 (ALERTS_H_SEVERITY); read :322. VERIFIED. Not a closed list; only its sort rank is keyword-derived (alertsSeverityRank_, :60 |
| `category` | READ | _ALERTS tab. Alerts.gs:57 (ALERTS_H_CATEGORY); read :323. VERIFIED. Also compared in the resolve path at :847. |
| `message` | READ | _ALERTS tab. Alerts.gs:58 (ALERTS_H_MESSAGE); read :313. VERIFIED. Capped at ALERTS_MAX_TEXT = 1000 (:101). Also compared at :848 and truncated to 400 |
| `action` | READ | _ALERTS tab. Alerts.gs:59 (ALERTS_H_ACTION); read :325. VERIFIED. |
| `status` | READ | _ALERTS tab. Alerts.gs:60 (ALERTS_H_STATUS); read :312, tested by alertsIsActive_ :617. VERIFIED. The only column deciding whether an alert is open. N |
| `resolved_at` | READ | _ALERTS tab. Alerts.gs:61 (ALERTS_H_RESOLVED_AT); read :329. VERIFIED. Deliberately never used to decide open/closed (:327-328). |
| `Raised` | READ | 🔔 Notifications mirror tab (headers on row 5). Alerts.gs:66 (ALERTS_M_RAISED); read :351. VERIFIED. |
| `Severity` | READ | 🔔 Notifications. Alerts.gs:67 (ALERTS_M_SEVERITY); read :345. VERIFIED. A row with no Severity AND no Status is layout, not an alert (:347). |
| `Category` | READ | 🔔 Notifications. Alerts.gs:68 (ALERTS_M_CATEGORY); read :353. VERIFIED. |
| `What happened` | READ | 🔔 Notifications. Alerts.gs:69 (ALERTS_M_MESSAGE); read :354. VERIFIED verbatim — the mirror's own wording for `message`. |
| `Do this` | READ | 🔔 Notifications. Alerts.gs:70 (ALERTS_M_ACTION); read :355. VERIFIED verbatim — the mirror's own wording for `action`. |
| `Status` | READ + WRITE | 🔔 Notifications. Alerts.gs:71 (ALERTS_M_STATUS); read :346; whitelist :74 (ALERTS_MIRROR_WHITELIST); write via bridgeUpdateRow_ :857-861 with values f |
| `date` | READ | _LEDGER tab (hidden, 73 columns). MISSING FROM CLAIM. Alerts.gs:152 (ALERTS_LEDGER_EXPECT); resolved :395, sorted :399, read :407. |
| `weekday` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:151 (ALERTS_SERIES_NOTES) and :152; read :413. |
| `z` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:150 (ALERTS_SERIES_NUMS); read :409-412 as a number so the client can compare it against _CONFIG's z_threshold. |
| `forecast` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:150 (ALERTS_SERIES_NUMS); read :409-412. |
| `why` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:151 (ALERTS_SERIES_NOTES); read :413, capped at 300 chars. Carries the workbook's own verdict text. |
| `orders` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:125 (ALERTS_KPI metric); read :408. label 'Orders/day', agg avg. |
| `sale_amount` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:126; read :408. label 'Revenue/day'. |
| `aov` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:127; read :408. |
| `ctr` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:128; read :408. Target key target_ctr. |
| `cvr` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:129; read :408. Target key target_cvr. |
| `ad_per_order` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:130; read :408. label 'Ad £/order', good 'low', target target_ad_per_order. |
| `tacos` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:131; read :408. Stored as a decimal (0.1935), never a percent — a cell carrying '%' is treated as missing (:190 |
| `net_sales` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:132; read :408. label 'Net £/day'. |
| `ad_spend` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:133; read :408. |
| `impressions_day` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:134; read :408. One of the TWO impressions columns (:8-10). |
| `impressions_30d` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:135; read :408. agg 'last'. |
| `views` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:136; read :408. |
| `refund_rate` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:137; read :408. |
| `str_pct` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:138; read :408. Target key target_str. |
| `promo_share` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:139; read :408. |
| `listings_active` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:140; read :408. agg 'last'. |
| `listings_new` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:141; read :408. agg 'sum'. |
| `listings_deleted` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:142; read :408. agg 'sum'. |
| `listing_violation` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:143; read :408. agg 'last'. |
| `late_delivery` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:144; read :408. Target key target_late_pct. |
| `inad_rate` | READ | _LEDGER. MISSING FROM CLAIM. Alerts.gs:145; read :408. Target key target_inad_pct. |
| `key` | READ | _CONFIG tab. Alerts.gs:372 (expect list); resolved :375, read :377. VERIFIED. |
| `value` | READ | _CONFIG tab. Alerts.gs:372; resolved :375, read :379 through alertsNum_ — a non-numeric value is discarded, not stored. |
| `description` | declared, NEVER read | _CONFIG tab. Alerts.gs:372 only. VERIFIED CORRECT: alertsKeyMap_ at :375 maps only key and value; 'description' is passed solely as an `expect` hint t |
| `z_threshold` | READ (row VALUE in _CONFIG's `key` col | Alerts.gs:112 (ALERTS_CFG_KEYS); matched :378, value stored :380, surfaced :516. Fallback 2 (:115). |
| `drop_threshold` | READ (row VALUE in _CONFIG's `key` col | Alerts.gs:112; matched :378; used :471. Fallback -0.15 (:115). |
| `delta_threshold` | READ (row VALUE in _CONFIG's `key` col | Alerts.gs:112; matched :378; used :472. Fallback -0.1 (:115). |
| `dashboard_days` | READ (row VALUE in _CONFIG's `key` col | Alerts.gs:112; matched :378; used :487-488, clamped to 1..400. Fallback 30 (:115). |
| `target_ad_per_order` | READ (row VALUE in _CONFIG's `key` col | Alerts.gs:113; matched :378; used :454/:475-477. NO fallback — ALERTS_CFG_FALLBACK (:115) holds only the four threshold keys. |
| `target_tacos` | READ (row VALUE in _CONFIG's `key` col | Alerts.gs:113; matched :378. No fallback. |
| `target_ctr` | READ (row VALUE in _CONFIG's `key` col | Alerts.gs:113; matched :378. No fallback. |
| `target_cvr` | READ (row VALUE in _CONFIG's `key` col | Alerts.gs:113; matched :378. No fallback. |
| `target_late_pct` | READ (row VALUE in _CONFIG's `key` col | Alerts.gs:114; matched :378. No fallback. |
| `target_inad_pct` | READ (row VALUE in _CONFIG's `key` col | Alerts.gs:114; matched :378. No fallback. |
| `target_str` | READ (row VALUE in _CONFIG's `key` col | Alerts.gs:114; matched :378. No fallback. |
| `ACTIVE` | READ (cell VALUE, not a header) + WRIT | Alerts.gs:76 (ALERTS_STATUS_ACTIVE); compared normalized at :617 so case does not matter; passed as bridgeUpdateRow_'s matchValue at :859. VERIFIED. |
| `RESOLVED` | WRITE (cell VALUE, not a header) | Alerts.gs:77 (ALERTS_STATUS_RESOLVED); written into the mirror Status cell at :885. VERIFIED. |
| `ENGINE REPORT (whole tab)` | WRITE — tab CREATED and cleared | MISSING FROM CLAIM, and it refutes the 'only cell written' claim. NightBackup.gs:167 `ss.getSheetByName('ENGINE REPORT') || ss.insertSheet('ENGINE REP |
| `M98M ENGINE REPORT — <account>` | WRITE (literal cell text) | ENGINE REPORT tab, A1. NightBackup.gs:169. Followed by a provenance line and a blank row. |
| `30-DAY SUMMARY` | WRITE (literal section banner) | ENGINE REPORT tab. NightBackup.gs:170. Below it, label/value pairs from the engine's account_summary query (:173): account, orders_30d, units_30d, rev |
| `DAILY BOOKS (newest first)` | WRITE (literal section banner) | ENGINE REPORT tab. NightBackup.gs:176. Followed at :177 by the sales_daily header row written verbatim from the engine: account, date, sold, oe, cost, |
| `account_name` | READ | Portal DB CONNECTIONS tab — locates the workbook. Alerts.gs:273; NightBackup.gs:164; SheetBridge.gs:97/:100. |
| `scope` | READ | Portal DB CONNECTIONS. Alerts.gs:270 (must equal 'account'). |
| `sheet_kind` | READ | Portal DB CONNECTIONS. Alerts.gs:271 (must equal ALERTS_KIND 'account_report', :42); NightBackup.gs:153; Config.gs:100 ACCOUNT_SHEET_KINDS. |
| `spreadsheet_id` | READ | Portal DB CONNECTIONS. Alerts.gs:272; NightBackup.gs:166; SheetBridge.gs:97. |

#### Accepted alternate spellings

- 🔔 Notifications | Notifications — the mirror tab's two declared name candidates (Alerts.gs:48); the claim names only the emoji form
- Header matching is normalization-based throughout, so every header in this contract also matches any case/punctuation/whitespace variant: bridgeNormalizeHeader_ (SheetBridge.gs:29-31) and alertsNorm_ (Alerts.gs:170-174) lowercase, fold newl
- Tab names also match on unique containment after a 31-char Excel truncation (SheetBridge.gs:192-200), so a renamed tab can still resolve.
- ACTIVE / RESOLVED status values are compared normalized (Alerts.gs:617), so 'active', 'Active' and 'ACTIVE' are equivalent; ALERTS_STATUSES (:78) is returned to the client as a closed list at :773 — unlike severity, which is deliberately op

#### Gotchas found during verification

- FALSE CLAIM — 'Status ... THE ONLY CELL THE PORTAL EVER WRITES IN THIS WORKBOOK'. Refuted by NightBackup.gs:151-189 (nbRefreshReportBooks_), which opens every account_report workbook with SpreadsheetApp.openById(String(c.spreadsheet_id)) at :166, does `ss.getSheetByName('ENGINE REPORT') || ss.insert
- MISSING — the entire `_LEDGER` tab. The visible portion of the contract lists no _LEDGER header at all, yet it is the workbook's largest read surface: the hidden 73-column tab read at Alerts.gs:388-421 with ALERTS_LEDGER_EXPECT (:152). 26 headers are addressed by name: date, weekday, z, forecast, wh
- MISSING — seven of the eleven _CONFIG row keys. The claim's list reaches z_threshold and stops. ALERTS_CFG_KEYS (Alerts.gs:112-114) is: z_threshold, drop_threshold, delta_threshold, dashboard_days, target_ad_per_order, target_tacos, target_ctr, target_cvr, target_late_pct, target_inad_pct, target_st
- MISSED ALTERNATE SPELLING — the mirror tab has TWO name candidates, not one. Alerts.gs:48: `const ALERTS_TAB_MIRROR = ['🔔 Notifications', 'Notifications'];`. The claim names only '🔔 Notifications'. The plain spelling is a deliberate fallback for a hand-renamed tab, and SheetBridge additionally accep
- INACCURATE DETAIL — `fingerprint` is read with a 200-char cap (Alerts.gs:311, and again on the resolve payload at :810), not the 1000-char ALERTS_MAX_TEXT. The 1000 cap applies to `message` and `action` only (:313, :325, :354, :355).
- UNSTATED, MATERIAL — Dashboard.gs's actionAccountReportRows_ (:1013-1019) contributes ZERO named columns to this contract and the claim should say so. It calls bridgeReadRows_ with no `tab` and no `expect` (:1017), so bridgePickSheet_ falls through to 'first non-hidden sheet' (SheetBridge.gs:183-185
- UNSTATED — a third and fourth file touch this workbook beyond the three named in the task: NightBackup.gs (writes, above) and Registry.gs:11, which is what maps the registry tab name to sheet_kind in the first place. Config.gs:100 declares account_report in ACCOUNT_SHEET_KINDS.
- UNSTATED — two header STRINGS double as sentinel cell VALUES used to discard layout rows: 'fingerprint' at Alerts.gs:316 (a row whose fingerprint cell equals the word 'fingerprint' is a repeated header) and 'Status' at :348 (same for the mirror's repeat at row 56). If the claim lists ACTIVE and RESO

---

### 3. Central Main Sheet (Account Management)

*One per account. Item facts, suppliers, cost.*

#### Tab names

- Main Sheet
- Wrong Advertising
- UMAR- Selected Listing
- Selected Listing
- HAMZA UMAR - Listing Revision
- Listing Revision

#### Columns

| Header (exact) | Portal | Purpose |
|---|---|---|
| `eBay Item No` | READ (item facts) + WRITE match key | CONFIRMED. Item identity on 'Main Sheet'. Expect lists: Engine.gs:340, Advertising.gs:89, CustomerService.gs:133 (CS_MAIN_ITEM = CustomerService.gs:14 |
| `Listing Title` | READ only | CONFIRMED read-only — never in any write whitelist. Engine.gs:339 expect list only (no title field in FIELDS, Engine.gs:381-393). Advertising.gs:88, : |
| `Image Link` | READ only | CONFIRMED read-only. Engine.gs:339 expect list only (never extracted). Advertising.gs:88 (expect only — Advertising never reads it). CustomerService.g |
| `Sold For` | READ only | CONFIRMED read-only. Engine.gs:339 expect list only. Advertising.gs:88; CustomerService.gs:132 + CS_MAIN_SOLD at :135; Signals.gs:100; PotentialCpc.gs |
| `Order Earning` | READ only | CONFIRMED read-only. Engine.gs:339 expect, :383 pick(['Order Earning']), :406 pushed as `oe`. Also Advertising.gs:88; CustomerService.gs:132 + CS_MAIN |
| `Aliexpress Cost` | READ + WRITE (sole writer: Customer Se | CONFIRMED as the only cost column the portal writes on 'Main Sheet'. READ: Engine.gs:339, :384, :407; Advertising.gs:89; Signals.gs:101; PotentialCpc. |
| `Profit ` | READ ONLY — never written by the porta | CONFIRMED, trailing space intact and load-bearing. Engine.gs:339 (with trailing space), :385 pick(['Profit']) — the alias works because bridgeNormaliz |
| `Campaign Selection` | READ + WRITE (writers: Advertising and | CONFIRMED. READ: Engine.gs:340, :386, :409; Advertising.gs:89, ADV_CAMPAIGN_COL at :90, :632; CustomerService.gs:133 + CS_MAIN_CAMPAIGN at :139; Signa |
| `Current Campaign Selection` | READ ONLY — deliberately excluded from | CONFIRMED. Engine.gs:340, :387, :410; Advertising.gs:89, ADV_CURRENT_CAMPAIGN_COL at :91, :633; CustomerService.gs:133 + CS_MAIN_CURRENT_CAMPAIGN at : |
| `Current Supplier Working` | READ ONLY (no code path writes it) | CONFIRMED. Engine.gs:341 expect, :388 pick(['Current Supplier Working','Current Supplier']), payload at Engine.gs:411 (NOT :412 as claimed). Named in  |
| `Ali Express Link 1` | READ ONLY | CONFIRMED. Engine.gs:341, :389 pick(['Ali Express Link 1','AliExpress Link 1','Supplier Link 1','Ali Express Link']), payload at Engine.gs:412 (NOT :4 |
| `Suuplier 2` | READ ONLY | CONFIRMED — genuinely two u's. Engine.gs:341, :390 pick(['Suuplier 2','Supplier 2','Supplier Link 2']), payload at Engine.gs:413 (NOT :414). Source co |
| `Supplier 3` | READ ONLY | CONFIRMED. Engine.gs:341, :391 pick(['Supplier 3','Suuplier 3','Supplier Link 3']), payload at Engine.gs:414 (NOT :415). Listing.gs:344. The 'Suuplier |
| `eBay Category (FVF %)` | READ ONLY | RESTORED — the claimed contract was truncated mid-entry at 'eBay Category' and never stated this column's access or evidence. Full verbatim header is  |

#### Accepted alternate spellings

- eBay Item No → aliases accepted at Engine.gs:382: 'eBay Item Number', 'Item No'
- Aliexpress Cost → aliases at Engine.gs:384: 'AliExpress Cost' (REDUNDANT — normalizes identically), 'Ali Express Cost' (genuinely distinct)
- Profit → alias 'Profit' at Engine.gs:385; works because bridgeNormalizeHeader_ trims (SheetBridge.gs:37). SheetBridge.gs:553 pins that it is NOT 'Our Profit'
- Current Supplier Working → alias 'Current Supplier' (Engine.gs:388)
- Ali Express Link 1 → aliases 'AliExpress Link 1', 'Supplier Link 1', 'Ali Express Link' (Engine.gs:389); SheetBridge.gs:552 pins 'Ali Express Link ' ≠ 'AliExpress Link'
- Suuplier 2 → aliases 'Supplier 2', 'Supplier Link 2' (Engine.gs:390); SheetBridge.gs:551 pins 'Suuplier 2' ≠ 'Supplier 2'
- Supplier 3 → aliases 'Suuplier 3' (found nowhere else in the tree), 'Supplier Link 3' (Engine.gs:391)
- eBay Category (FVF %) → aliases 'eBay Category', 'Category (FVF %)' (Engine.gs:392)

#### Gotchas found during verification

- SCOPE OVERREACH — the contract calls itself "the Central / Account Management workbook" but every column listed lives on ONE tab, 'Main Sheet'. The same kind:'central' workbook holds other tabs the portal touches, several of which it WRITES: 'Wrong Advertising' (ADV_ALARM_TAB, Advertising.gs:104, re
- BOTH WRITE CLAIMS ARE UNQUALIFIED — 'READ + WRITE' is stated as if live. bridgeUpdateRow_ gates on bridgeWriteEnabled_() at SheetBridge.gs:394; that reads BRIDGE_WRITE_FLAG = 'pipeline_write_external' (SheetBridge.gs:13, :276-278), whose default in Config.gs:96 is 'false' with the comment 'the pipel
- SIGNALS LINE NUMBERS ARE OFF BY ONE THROUGHOUT. Claimed 'Signals.gs:96 (SIG_MAIN_IMAGE)' — line 96 is `const SIG_MAIN_TAB = ['Main Sheet'];`. SIG_MAIN_IMAGE is line 97. Claimed 'Signals.gs:97' for Listing Title — line 97 is SIG_MAIN_IMAGE; SIG_MAIN_TITLE is line 98. Claimed 'Signals.gs:99' (for both
- FOUR ENGINE PAYLOAD LINES ARE OFF BY ONE. Claimed Current Supplier Working :412, Ali Express Link 1 :413, Suuplier 2 :414, Supplier 3 :415. Actual Engine.gs push lines are 411, 412, 413, 414 respectively; line 415 is `category:`. (The pick() lines :388-:391 the claim cites are all correct, as are :4
- CustomerService.gs:957 CITED FOR THE '↳' MARKER IS A COMMENT LINE, not code. Lines 956-958 are the explanatory comment; the actual variation flag is `out.variation = String(out[CS_MAIN_TITLE] || '').charAt(0) === '↳';` at CustomerService.gs:959, and the filter is at CustomerService.gs:968. (The pair
- 'AliExpress Cost' IS NOT A DISTINCT SPELLING. The claim says "Engine also accepts 'AliExpress Cost' and 'Ali Express Cost'". bridgeNormalizeHeader_ (SheetBridge.gs:33-38) lowercases and folds every non-alphanumeric run to one space, so 'Aliexpress Cost' and 'AliExpress Cost' both normalize to 'aliex
- Advertising.gs comment span misstated: claimed "':92-96 (comment: deliberately OUT)'". The comment block is Advertising.gs:92-95; line 96 is `const ADV_CAMPAIGN_WHITELIST = [ADV_CAMPAIGN_COL];`, code not comment.
- MISSING ACCESS DIMENSION — the contract records no role gating. 'Order Earning' and 'Profit' are both in PROFIT_FIELDS (Auth.gs:7) and are stripped server-side before payloads leave for restricted roles: stripForRole_ (Auth.gs:26-41, exact-key match at :34), plus normalized variants at SheetBridge.g

---

### 4. Monthly Sheet + workbook Dashboard tiles

*Feeds the management dashboard tiles.*

#### Tab names

- Monthly Sheet (business workbook, READ)
- 📊 Dashboard (business workbook, READ, current month tiles)
- Dashboard (business workbook, READ, alternate candidate for the same tab)
- <Month> Overall Report (business workbook, READ, previous month tiles only)
- DASH_CACHE (portal DB, WRITE — the only business-facing figures the module persists)
- ACTIVITY_LOG (portal DB, WRITE — DASH_BUILD_FAIL, DASH_UNATTRIBUTED_ROW, DASH_CACHE_BUILD, DASH_REFRESH)

#### Columns

| Header (exact) | Portal | Purpose |
|---|---|---|
| `Monthly Sheet` | READ (tab name) | CONFIRMED. DASH_MONTHLY_TAB = ['Monthly Sheet'] at Dashboard.gs:89; used at :473 (with expect: DASH_MONTHLY_HEADERS) and :1006 (actionSalesAnalysisRow |
| `Date` | READ | CONFIRMED as a header read: declared Dashboard.gs:34, read at :294 via dashParseDate_(dashCell_(rec, map, DASH_COL_DATE)); parser at :258-279 handles  |
| `Orders` | READ | CONFIRMED. Declared :35, read :297, summed :312, emitted :367. In DASH_MONTH_METRICS (:77) therefore in DASH_SUMMABLE (:82). Also in the ads view (:87 |
| `Units` | READ | CONFIRMED. Declared :36, read :298, summed :313, emitted :368. In DASH_SUMMABLE. Also in the ads view (:87). |
| `Sold (B)` | READ | CONFIRMED including the sharp part. Declared :37, read :299, summed :314, re-emitted under the TILE name 'Sold' at :361. Grep confirms DASH_COL_SOLD a |
| `Earning (H)` | READ | CONFIRMED. Declared :38, read :300, summed :315, emitted :369. In DASH_SUMMABLE. NOT in the ads view. |
| `AliExpress (I)` | READ | CONFIRMED. Declared :39, read :301, summed :316, re-emitted as tile 'AliExpress Cost' at :363. Grep confirms DASH_COL_ALIEXPRESS appears only at :39,  |
| `All Priority incl VAT (N)` | READ | CONFIRMED on every count. Declared :40, read :302, summed :317, emitted :370; it is the N of the recomputed ratio (:379, :842) and the N of the ads ti |
| `General fees` | READ | CONFIRMED. Declared :41, read :303, summed :318, emitted :371, VAT-grossed at (1 + DASH_VAT_RATE) inside the ads tile (:364; DASH_VAT_RATE = 0.2 at :9 |
| `Ad Waste` | READ | CONFIRMED, contradiction included. Declared :42, read :304, summed :319, emitted :372; a per-day metric (:84, :387) and a per-week one (:527, :533). T |
| `Raw Profit (T)` | READ | CONFIRMED. Declared :43, read :305, summed :320, emitted :373; the T denominator at :379 and, for the fleet total, at :841-842. In DASH_SUMMABLE and i |
| `Returns (U)` | READ | CONFIRMED. Declared :44, read :306, summed :321, emitted :374; feeds the RETURNS tile as (returns + old_returns) at :365, where old_returns comes from |
| `Actual Profit (V)` | READ | CONFIRMED. Declared :45, read :307, summed :322, emitted :376; the ACTUAL PROFIT tile adds old_actual on top (:356, :362). It is §13.1's 'profit yeste |
| `Ratio N/T` | DECLARED; its CELL is never read, but  | PARTLY WRONG as claimed. Confirmed: declared :46, listed in DASH_MONTHLY_HEADERS (declared :47-49, the literal sits on line 49), and grep shows NO das |
| `Trend` | DECLARED, never read | CONFIRMED. A bare literal inside DASH_MONTHLY_HEADERS at Dashboard.gs:49; no dashCell_ call, no metric key, no output. Its only effect is the +12 scor |
| `Month-to-date` | DECLARED, never read | MISSING FROM THE CLAIM (its list was truncated at 'Trend'). Bare literal in DASH_MONTHLY_HEADERS at Dashboard.gs:49. Same status as 'Trend' — expect-l |
| `Profit graph` | DECLARED, never read | MISSING FROM THE CLAIM. Bare literal in DASH_MONTHLY_HEADERS at Dashboard.gs:49. Expect-list scoring only. It has no counterpart at all in docs/M98M-P |
| `Sold` | READ (tile label, workbook Dashboard / | MISSING FROM THE CLAIM. DASH_TILE_SOLD at :52. Matched by EXACT normalized equality (n === 'sold', :409), value taken from row 4 of the fixed A1:P4 co |
| `ACTUAL PROFIT (after old returns)` | READ (tile label) | MISSING FROM THE CLAIM. DASH_TILE_PROFIT at :53. Matched by SUBSTRING containment on 'actual profit' (:405), not equality. Portal value = Σ Actual Pro |
| `AliExpress Cost` | READ (tile label) | MISSING FROM THE CLAIM. DASH_TILE_ALIEXPRESS at :54. Matched by SUBSTRING containment on 'aliexpress' (:406). Portal value = Σ AliExpress (I) (:363). |
| `All Ads incl VAT (waste inside)` | READ (tile label) | MISSING FROM THE CLAIM. DASH_TILE_ADS at :55. Matched by SUBSTRING containment on 'all ads' (:407). Portal value = Σ N + 1.2 × Σ General fees (:364).  |
| `RETURNS` | READ (tile label) | MISSING FROM THE CLAIM. DASH_TILE_RETURNS at :56. Matched by PREFIX (indexOf('returns') === 0, :408) because the live label carries its own split — 'R |
| `Margin` | READ (tile label) | MISSING FROM THE CLAIM. DASH_TILE_MARGIN at :57. Matched by EXACT normalized equality (n === 'margin', :410). A ratio metric (:62): excluded from DASH |
| `Returns — old` | PORTAL-OWNED metric name — NOT a sheet | MISSING FROM THE CLAIM, and the one string most likely to be mistaken for a column. DASH_METRIC_RETURNS_OLD at :66, spelled with an EM DASH. No such h |
| `DASH_CACHE` | WRITE (portal DB tab, not a business s | Columns metric/account/period/value/computed_at (Config.gs:21). Opened via getPortalDb_(false) at :561; setValues :595, setNumberFormat on cols 1-3 an |
| `ACTIVITY_LOG` | WRITE (portal DB tab) | MISSING FROM THE CLAIM, which said DASH_CACHE was the only write target. logActivity_ is called four times in this module: DASH_BUILD_FAIL (:664), DAS |

#### Accepted alternate spellings

- '📊 Dashboard' — Dashboard.gs:90, FIRST candidate in DASH_TILE_TAB and the live tab name; omitted by the claim, which named only 'Dashboard'
- 'Dashboard' — Dashboard.gs:90, second candidate; folds to the same normalized 'dashboard' as the emoji form, so the pair is belt-and-braces rather than two distinct matches
- '<Month> Overall Report' — not a literal; built at Dashboard.gs:486 from DASH_MONTH_NAMES (:92-93) + DASH_OVERALL_SUFFIX = ' Overall Report' (:91), single candidate, previous month only
- 'Monthly Sheet' — Dashboard.gs:89, genuinely single-candidate with no alternate spelling anywhere; independently hardcoded as ['Monthly Sheet'] at AuditAgent.gs:84
- unique-containment tab fallback — SheetBridge.gs:194-200 would accept a near-miss tab name; neutralised for this module by the dashTabIsCandidate_ equality re-check at Dashboard.gs:423 and :477
- 'Month-to-date' (code, Dashboard.gs:49) vs 'MTD' (spec, docs/M98M-Portal-Master-Prompt.md:195) — divergent spellings of the same column; inert only because the column is never read
- 'All Ads incl VAT (waste inside)' (code, Dashboard.gs:55) vs 'All Ads incl VAT' (spec, docs/M98M-Portal-Master-Prompt.md:195) — the code's tile constant carries a parenthetical the spec does not; matching survives because dashTileFor_ tests

#### Gotchas found during verification

- WRITE SCOPE — the claim's 'the only writes are into the portal's own DASH_CACHE tab' is FALSE as stated. Also written: ACTIVITY_LOG via logActivity_ (Dashboard.gs:664, :673, :688, :989), the script property DASH_SWEEP_CURSOR (:681), the CacheService key 'dash_refresh' (:987), plus setNumberFormat (:
- TWO HEADERS OMITTED — 'Month-to-date' and 'Profit graph' are both in DASH_MONTHLY_HEADERS (Dashboard.gs:49) and were left out (the claim's list was truncated mid-sentence at 'Trend'). Both are declared-but-never-read, identical in status to 'Trend'. 'Month-to-date' also does not match the spec's spe
- SIX TILE LABELS AND ONE PORTAL METRIC OMITTED — the claim covers Monthly Sheet columns but not the tile vocabulary it says the module reads: 'Sold' (:52), 'ACTUAL PROFIT (after old returns)' (:53), 'AliExpress Cost' (:54), 'All Ads incl VAT (waste inside)' (:55), 'RETURNS' (:56), 'Margin' (:57), plu
- MISSED ALTERNATE TAB SPELLING — DASH_TILE_TAB = ['📊 Dashboard', 'Dashboard'] (Dashboard.gs:90). The claim names only the second candidate; the emoji-prefixed form is listed FIRST and is the live tab name (see the module header comment at :4). Both fold to 'dashboard' through bridgeNormalizeHeader_ s
- OVERALL REPORT TAB IS CONSTRUCTED, AND ONLY FOR THE PREVIOUS MONTH — '<Month> Overall Report' is not a constant: DASH_OVERALL_SUFFIX = ' Overall Report' (:91) is concatenated onto DASH_MONTH_NAMES[prevMonth-1] at :486, passed as a SINGLE-candidate list. The Dashboard / 📊 Dashboard tab is read only f
- TILE-LABEL MATCHING IS NOT NORMALIZED EQUALITY — the claim's blanket 'all header/tab matching is normalised through bridgeNormalizeHeader_' holds for Monthly Sheet headers (dashHeaderMap_ :239-249) and tab names (dashTabIsCandidate_ :393-400), but dashTileFor_ (:402-412) uses SUBSTRING containment f
- 'Ratio N/T' STATUS UNDERSTATED — 'declared but its cell is never read' is CORRECT (grep confirms no dashCell_ call for DASH_COL_RATIO). But 'appears in the expect list only' is WRONG: dashHeaderMap_ (:242) builds a map entry for it, and it is a member of DASH_MONTH_METRICS (:79) and DASH_ADS_VIEW_ME
- 'Date ... Monthly Sheet col A' IS NOT EVIDENCED — column letters exist only in the comment at Dashboard.gs:32 ('row 1, cols A–P'). No positional access occurs anywhere: bridgeOpenTab_ finds the header row by scoring the first BRIDGE_SCAN_ROWS = 10 rows (SheetBridge.gs:19, :121-143) and inherits blan

---


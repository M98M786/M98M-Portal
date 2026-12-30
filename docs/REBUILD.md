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

**Step 7. eBay.** In the eBay developer account, take the app ID, cert ID, dev ID and RuName. In the portal open Account health, then eBay connections, and give consent once for each selling account. *Check:* `orderSync` brings in today's orders for every account. Then AliExpress: the app's callback address must be the portal's front address with the closing slash; store its AppKey and App Secret on the AliExpress connection page and connect each buying account. *Check:* the test box on that page reads one product. Then Alibaba: the app's callback address must be the portal's address followed by `/alibaba/`; store its AppKey and App Secret on the Alibaba connection page and connect the buyer account. *Check:* its test box reads one product.

**Step 8. The data.** Load the backups in A8 before the clock starts, so that no job works on an empty database.

**Step 9. The clock.** Add the cron slots exactly as in `engine/crons.json` (Part C; 38 since 28 Dec 2026, when `0-42,44-59 * * * *` was added for the every-minute AliExpress picture searches, `hiApiRound`; that same minute also starts the Hunting page's night pre-read of market data, `hiMktNight`, 00:10 to 06:50 UK, which has no slot of its own and is done by the office PC's Terapeak reader: with that PC asleep the reads wait and nothing else stops; and, since 28 Dec 2026, the Marketing page's night competitor finder, `mkCompNight`, from 00:12 UK until 40 finds are done, also without a slot of its own) and the Google triggers in A6. *Check:* after an hour, `sync_state` shows a recent `last_ok` for every hourly job.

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
| Database, `engine_config` | `ae_app`, `ae_acct:<id>` | the AliExpress app's key and secret, and one permission per AliExpress buying account. Sealed with a key made from `SYNC_KEY`: a new `SYNC_KEY` means entering them again. Not in any backup | openservice.aliexpress.com, App Overview; then Connect on the AliExpress connection page. Each account must be connected again every 60 days |
| Database, `engine_config` | `ae_ord:<eBay order>` | one sealed record per AliExpress order placed by hand (state, plan, AliExpress numbers): it stops an order being placed twice. Not in any backup | nowhere: after a loss look on AliExpress before ordering again |
| Database, `engine_config` | `ae_door_key` | the SHA-256 of the order door's key (AliExpress orders by hand without a browser, action `aeDoor`). The key itself stands only in a file in the owner's own folder on the PC, outside this repository. Not in any backup | on the PC `node scripts/aedoor.js newkey` (or `hash`), then Management calls `aeDoorKeySet` with the SHA-256 it prints; `off: true` shuts the door |
| Database, `engine_config` | `ae_fill` | the filler pool: the cars read as charging 1.99 whatever the basket holds (product, option, price, stock, times used, why set aside). Products only. Not in any backup | `node scripts/aedoor.js fill <products>`: every car is read afresh from AliExpress, nothing is lost with it |
| Database, `engine_config` | `ae_fill_find` | the finder round's notebook: its search words, where the search stands, which products were read as unfit and when, what the last round did. Products only. Not in any backup | the words again with `fill_words` through the order door; the rest rebuilds itself |
| Database, `engine_config` | `ae_shadow` | what the standing shadow found for each open order (order number, sums, reason; no buyer), and its off switch. Not in any backup | nowhere: the rounds fill it again within the hour |
| Database, `engine_config` | `ae_gb` | AliExpress's own list of cities for the four UK nations, read through the AliExpress connection and kept a week. Places only | nowhere: it is read again by itself at the next order |
| Database, `engine_config` | `ae_map:<eBay listing>` | which supplier product and option a listing's buyer's words mean, learned from every AliExpress order placed through the portal and from `teach`. Products and option names only. Not in any backup | nowhere: it is learned again order by order; until then the batch asks a person for those options |
| Database, `engine_config` | `abb_app`, `abb_acct:<id>` | the Alibaba.com app's key and secret, and the buyer account's permission. Sealed with the same key made from `SYNC_KEY`. Not in any backup | openapi.alibaba.com, App Overview; then Connect on the Alibaba connection page. While the app stands on Test the account must be connected again every 7 days |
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
| `runLossEscalationSweep` | every 5 minutes; also repairs the hunting backup workbook, and carries on an unfinished nightly backup |
| `buildDashboardCache` | every 15 minutes |
| `runMissedCheckpointSweep` | hourly; also carries the AliExpress order-number sweep |
| `runSubmissionEscalationSweep` | hourly |
| `consumeAgentQueue` | hourly |
| `nightlyBackup` | daily, 4 to 5 am Pakistan time; also starts the Engine table backup, which is done in parts (Google ends a run at six minutes) |
| `generateRecheckRows` | daily, 6 to 7 am Pakistan time |

Three more are made by code and listed in Part E: `pushSheetRowsHot`, `pushOrderBooksMirror` and `booksRefundTick`.

## A7. The parts that are not in this repository

A rebuild from this repository alone will not bring these back. Each needs its own copy kept.

| Part | What it does | Where it lives |
|---|---|---|
| Daily profit books (`m98m-profit`) | builds each account's Sales Analysis day tab and Monthly Sheet from the order sheet and eBay, every morning | the owner's PC |
| Account reports (`m98m-account-report`, and a separate one for Hafiza) | an hourly report for each account | the owner's PC |
| Customer-service drafts (`cs_shadow_live`, inside `m98m-profit`) | reads each eBay inbox and drafts the replies shown on eBay Live Customer Service | the owner's PC |
| Supplier reader (`m98m-supplier-reader`) | **since 28 Dec 2026 a stand-by**: the Engine reads AliExpress through its own connection (All instructions, AliExpress connection), and this reader's AliExpress queues are empty while an account is connected. Without one it reads AliExpress prices and dead links through a real browser, and searches AliExpress by picture for the Hunting page (the page code is served by the Engine at `/hi/js/ali.mjs`). Since 26 Dec 2026 it also holds `hi_eye.py`, the automatic photo check: a hidden Windows task, "M98M hunting photo check", three times an hour (at :15, :35 and :55 since 28 Dec 2026), with no browser. It asks the Engine for the waiting photo pairs (`hiEyeQueue`, the supplier reader's key), compares them with the Claude command-line tool, and files what it is sure of (`hiEyeReport`). The PC must stay awake on mains power (sleep on mains is set to never). The same folder holds the **Terapeak reader** of the Product Hunt page: a resident Claude session in the Chrome that is signed in to eBay Seller Hub (`af_tp_resident.md` is its standing instruction, `af_next.py tp` hands it the next job). Its page code is one function, written in the Engine (`HA_JS.tp`, served at `/hi/js/tp.mjs`) and kept in that eBay page's own storage under the name `m98mTp`. An eBay page may load pictures from anywhere but scripts from nowhere else, so the Engine also serves the function as a bitmap, `/hi/js/tp.bmp`, and one line in the reader's instruction reads it back off a canvas: nothing is typed by hand. Since 26 Dec 2026 a job that names a listing is handed over as `<token>.<item number>`: the function reads Terapeak (30 days, 90 days, 2 years, the 50 best sellers' prices) and the listing's purchase history together and hands them to `/hi/tp`. The page counts the listing's sales figures (its Demand Insights section) from those purchase rows itself. The older second step, a photograph of the purchase-history page with the extension's panel posted by form to `/hi/tph`, is switched off since 26 Dec 2026 (it held the reader 15 to 20 seconds a listing): `af_next.py` sends the page's address only while the empty file `data/af-history-photo-on` exists. `af_next.py <lane> 540` waits up to 540 seconds for a job (80 without the number; the reader instructions ask for 540 with the Bash tool's timeout at 600000), and only the newest poll of a lane may claim a job (each poll signs `data/af-poll-<lane>`). Which Chrome reads Terapeak is one line of `af_tp_resident.md` (its Claude in Chrome device) and, in words, the Engine constant `HA_TP_WHERE`: since 27 Dec 2026 the Chrome on the remote desktop where eBay is signed in as Hafiza, with the Claude in Chrome extension signed in to the owner's Claude account; any seller account's Seller Hub will do, and the two lines change together. A reader whose Chrome is not connected does not end: it runs `af_lane.py <lane> down browser 240` (tells the engine through `huntAutofillLane`, waits 4 minutes, tries again), and `af_next.py` tells the engine at each poll while the robot marker `af-robot` is fresh; the engine keeps both in `hi_meta` (`lane:<kind>:seen`, `lane:<kind>:down`, `lane:ali:robot`, `lane:<kind>:rang`), nothing to create. The watcher pauses 1 to 10 minutes after a reader that ends within 90 seconds. Other switch files in that `data` folder: `af-hs-on` (the idle AliExpress reader searches by picture), `af-robot` (written at a robot check: the picture searches pause 10 minutes; a hunter's own Auto-fill job is held only when the check met that job, which `af-last-ali` and `af-hs-last` tell apart). Read-only: nothing on eBay is clicked or changed | the owner's PC |
| Local Hunting collector (`m98m-local-hunting`) | since 26 Dec 2026: brings UK wholesalers' products to the Local Hunting page. A hidden Windows task, "M98M local hunting", every hour, with no browser. It reads each supplier's public catalogue (the shop's own product feed or a price file dropped in its `inbox` folder; `robots.txt` is obeyed and a refused page is left alone), keeps it in a small database of its own, looks each product up on eBay UK with the office PC's own eBay application (one job on one application, 4,700 look-ups in one eBay day at most, of the 5,000 eBay allows it; the day turns at 08:00 UK), and files what it found to the Engine: `lhFile`, and `lhQueue` for the stock readings and photo pairs the Engine wants next, both with the supplier reader's key. The supplier list is the `discovery` folder there (the owner's 107 suppliers of 23 Dec 2026 and the UK-wide search of 26 Dec). It judges nothing: the Engine does (`lhJudge`). The Engine's four tables (`lh_suppliers`, `lh_products`, `lh_stock`, `lh_log`) are not on the nightly backup list: the products come back by themselves at the next runs, but what a person confirmed about a supplier on the page (`lh_suppliers.edited`) and the stock history would have to be typed and gathered again. The PC must stay awake on mains power | the owner's PC |
| eBay order sync and Central sync | one script in each account's order sheet and one in its Central sheet | inside each Google Sheet, under Extensions, Apps Script |
| Listing tool, calculator and message servers | separate tools with their own repositories | GitHub, the owner's account |

## A8. The data, and how it comes back

**What is backed up.** Every night the Google side copies the Engine tables on its backup list and twenty Portal DB tabs into seven Google spreadsheets (49 tabs in all), and makes a dated copy of each and of the Portal DB, kept 30 days. The run is a queue in the Script Property `BACKUP_RUN`; it is reported as done only when every table is in. Every hunt is also written to the Product Hunting Backup Sheet. Part B marks each table that is on the nightly list.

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
- **The reference for that sum is the hunters' own calculator** (the separate calculator server). On 26 Dec 2026 its app was run beside the Engine on 156,510 sums: fee tables and order earning identical, 15 actual-profit figures one penny out at an exact half penny. Both copies now round as that calculator does, `round((v + EPSILON) × 100) / 100`. When that calculator changes, the two copies here change with it. **Known answer:** £29.99 in Clothes at 11.9%, supplier £13.89, click cost £2 → **£6.97** actual profit.
- **The Hunting page never prices under the competitor** (owner, 26 Dec 2026): our price is their price + £2 to + £3 (`price_up_min`, `price_up_max` in the Criteria); their price is what the buyer pays them, postage included (`hiTheirPrice`). Every hunting profit, the "supplier may cost at most" figure and the order of the picture searches are worked at that price.
- **Only suppliers with free delivery, or AliExpress Choice** (owner, 28 Dec 2026: "target only the suppliers that give free delivery in Choice, or free delivery outside it"). The kind of a supplier's delivery to the UK is read from AliExpress's own freight answer and kept with each reading (`hi_supplier_cands.ship_kind`: `free`, `choice`, `paid`, `none`, or empty while not read). Choice is told by its carrier code, its fee (£1.99) and its threshold (free in one basket from £8). A supplier that charges delivery outside Choice gives **no cost and no profit** (`hiSupSettle`), is never the picture match a sum is worked on (`hiMaybe`), is never filled in as link 2 or 3 (`haSupWhy`) and is not counted among the proven (`HI_SUP_FREE`). **The delivery charge is not added to the cost**: the cost stays the price read on the supplier's page. A supplier whose delivery is not read yet keeps its cost until the reading comes (`hiSupReread` for the proven, `hiShipFill` for the matches not confirmed yet).
- **The Product Hunt page's "Ways to sell"** (owner, 26 Dec 2026) is that same calculator sum on four routes at three prices: CPC (the click allowance, `ad_cost`), General (`general_rate`), and each of them in a sale event, at their price, + £2 and + £3. A sale event changes one thing: the buyer pays the list price less the discount, `S = r2(P − r2(P × pct ÷ 100))`, as the hunters' calculator's own promotion sum does. Hunters are given the profit only; the fee and ad lines go to Management and the Ops Head (`hiFeeView`). On 26 Dec 2026 the block was run beside the hunters' calculator on 370,944 cells and 230,144 lowest prices with no difference. **Known answer:** their £12.99, supplier £4.20, Home, Furniture & DIY → General at £14.99 leaves **£5.05**, CPC **£4.49**; 5% off £15.99 = £15.19 leaves **£5.16** by General.
- **Local Hunting's sums** (owner, 26 Dec 2026) are that same calculator and that same price rule, with a UK supplier's cost in place of AliExpress: cost = what we pay the supplier for one unit, VAT included, + one parcel as we pay it: the same kind of figure the calculator takes for AliExpress (it takes the reclaimed VAT off itself, so a before-VAT cost would count that relief twice). A supplier that sends free from an order value, or dearer above one, is costed by the product's own price (one product is one order): the office PC files such a product with `parcel_own`, which stands unless a person set that supplier's parcel price. A cost that rests on an assumed parcel price (£3.99, `LH_PARCEL_GUESS`) or an assumed VAT basis is marked, earns no more than 20 of the 30 profit points, and keeps Approve closed until a person confirms the supplier's terms. The cost blocks are £15 steps to £105 (`LH_BLOCKS`), a product is shown at 70 of 100 (`LH_SHOW_AT`), and the stock zones are critical under 10, red under 20, amber under 50 (`LH_ZONES`), each with a days-of-cover and a 7-day-fall rule beside it (`lhZone`). The most a supplier may cost for a product to leave £3 (`lhMaxCost`, `hiCostFor` at their price + the top of the band) is the target the search for a cheaper source works to. **Known answer:** supplier £8.64, their £19.99, Pet Supplies → at £22.99 CPC leaves **£6.17**, General **£5.96**.
- **The Marketing strategy page's sums** (27 Dec 2026) are that same calculator (`hiCalc`), worked for a live listing: the price is eBay's (worked back to the full price when a sale that eBay is applying holds the listing), the cost is the Central sheet's, else what the orders paid, else the hunt's, and the advert cost is the listing's own click spend of the last 30 days divided by its orders (`mkLeft`). A discount is offered only where an order then still leaves the floor (`mk_floor`, £1.00); a multi-buy ladder only where every step leaves more than the step before (`mkLadderOk`). The figures the plan is worked by are the `MK_DEFAULTS` in the Engine, each overridable by an `mk_<name>` row in `portal_config`; they are starting values taken from the two marketing reports of 22 and 23 Dec 2026, not owner rules. A play may run on many listings only after it went through on one (`mk_proven_<play>` in `portal_config`, written by the Engine after a clean test run). The page keeps five tables of its own (`mk_comp`, `mk_runs`, `mk_steps`, `mk_offer_plan`, `mk_choice`); the two-minute slot's `mkTick` finishes a run whose page was closed, and the ten-minute watcher-offer job reads `mk_offer_plan`. **Known answer:** £11.99 in the first fee category, supplier £4.50, clicks £0.80 an order → one order leaves **£3.40** (£4.20 before adverts); two units on the 10/12/15 ladder leave **£6.34**; one order after a 10% coupon **£2.58**.
- **The decision graphs are not money rules either** (28 Dec 2026). `dgBuild` (a listing, graphs 2 to 15, sent inside the brief as `dg`) and `dgShop` (an account, graphs 1 and 16, on the Marketing strategy board) draw the owner's file "Sell it or skip it, in 16 graphs" on this same calculator, with the owner's bars (`min_profit` £3, `idea_profit` £2) in place of the file's own formula and £2 target. They inform and write nothing: no job, rule or button reads a graph. The file's thresholds are `DG_DEFAULTS` in the Engine, each overridable by a `dg_<name>` row in `portal_config`; they are the file's starting values, not owner rules. They keep no table: the listing's days come from `adtool_listing_day`, delivery from `listing_speed_snap`, the supplier's rating from `ae_products` / `hi_supplier_cands`. **Known answer:** £9.99 in the first fee category, supplier £3.00, clicks £2.00 an order → the money steps end at **£2.32**; a 1% price rise is worth **6.8p** an order (the per-order fee held at the listed price's).
- **The plan's other work lines** on the Marketing strategy page (`mkLines`, 28 Dec 2026) are tasks for a person, never an eBay write. Their thresholds are `MK_LINE` in the Engine (`mk_<name>` rows override), taken from the 30-day plan of 23 Dec 2026: starting values, not owner rules.
- **The day's eBay Browse reads** (eBay's limit 5,000 a day; one application, never a second). The day is eBay's own, 08:00 to 08:00 UK in winter (`hiEbStart`, from the reset time eBay gives; midnight in California when it gives none). People may use 4,400 (`HI_DAILY_CALLS`). Of those, 2,000 (`HI_PEOPLE_KEEP`) are kept for people for the first 4 hours of eBay's day, shrinking evenly to 100 at hour 18 (02:00 UK); the hourly jobs share what is left evenly over the hours left (`hiPlan`, `hiReadsNow`, `hiScanNow`). A person's competitor search (`mkCompFind`) stops 120 reads before the people's limit so the hunters' Auto-fill keeps its share; the New item approval pre-read draws on the jobs' share; the night finder has 240 above the limit (`HI_NIGHT_MORE`). Before each of the two hourly runs eBay's rate-limit reading is stored (`hi_meta` `browse:quota`) and stands above our own count (`calls:<day>`). Every call is also counted under its page or job (`cb:<day>:<who>`, names in `HI_WHO`, kept 14 days). A find costs 3 to 7 reads, a repeat 1 to 3, the weekly refresh of a kept competitor 1; sellers read lately are kept two days (`hr:<item>` in KV), keyword totals three (`kt:<keyword>`).
- **The brief's readings are not money rules.** Life-cycle stage, crowding, room above the market and the two answers on the Product Hunt page are reading aids built at the owner's request; they are listed in full on the All instructions page (Product Hunt Page, "How the brief judges") and live between `the hunt's decision brief (HB)` and `the outcome loop` in the Engine. They keep nothing of their own: Terapeak's figures (`ha:tp:<keyword>`) and the listing's history (`ha:hist:<item>`) lapse after 6 hours, the page pictures (`ha:img:<key>`) after 30 days. The same read also rides in its job's row (`ha_jobs.result_json`), which the page is answered from while the cache catches up; a read older than 6 hours is not used from there either.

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

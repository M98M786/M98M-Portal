## 2 Jan 2027 — Refund box: a busy sheet no longer loses a decision

- Approve and Disapprove are kept at once and written as soon as the sheet is free. Several presses share one reading of the sheet.
- Google's own error text, which came in Arabic or Dutch, is never shown any more. The page says in English what happened.
- The hourly reading of the Midnight sheet waits its turn instead of giving up, which had left the list standing since 31 December.

## 2 Jan 2027 — Midnight Return Tasks: the refund box reads this month's tab and last month's

- On 1 January the refund box moved to the JANUARY tab at once, and the December rows still waiting for a decision dropped off it. Both tabs are now read until each row is finished.
- Approve, Disapprove and every refund result are written on the tab the row is on. Each row number on the page names its tab.
- A new month whose tab has not been made yet no longer stops anything: new rows go on last month's tab and Management gets one bell a day.
- A sheet write Google refused was recorded as written. It now shows as not written and is tried again.

## 1 Jan 2027 — Market graphs: an estimate for products with no last year; 13 weeks is now 14

- The 12-month and 2-year market graphs had no estimate for a product with under about 15 months of sales, and did not say why. Such a product now shows a rough estimate from its last 4 weeks with a shaded range; with too little to go by, the page gives the reason. The two answers do not use it.
- Every 13-week span of the market analysis is 14 weeks: the trend, the season, the life-cycle stage, the next weeks, what a listing could sell, and the words around them.

## 1 Jan 2027 — Profit after ads: losing listings split by launch age; the page is pinned

- Seven boxes split the group you pick by time since launch: 1, 2 and 3 weeks, 1, 2 and 3 months, and over 3 months. Each shows listings, money lost or kept, and ad spend; a click narrows the list and the ads map.
- Every listing shows its launch date and age.
- Profit after ads is pinned right under Sales analysis.

## 1 Jan 2027 — Refund rate by product, and the ads map

- Product Returns opens with refund rate by product: refunded orders out of all orders, highest first, with reasons, accounts and supplier links behind each bar.
- Profit after ads opens with the ads map: every listing's ad spend against what it kept or lost. A click opens that listing's graph.
- Product Returns no longer gives up while loading: its reads go out together and the supplier links read only what they need.

## 22 Dec 2026 — Order processing opened to the Order Processors

- Every Order Processor can open the page and sees all of it. The Team Lead now sees the buyer's name on this page too.

## 22 Dec 2026 — All instructions: the rebuild blueprint

- New department, Rebuild the system: the guide, the database, every job, action, page, sheet column and setting, with one download.
- Read from the source by the build, so it cannot go stale. Each page's rules now end with a technical sheet.

## 22 Dec 2026 — All instructions: details open below the boxes; all 70 entries checked against the code

- Press a section, its boxes stay; press a box and its rules open below them. Box text is shown in full.
- About 340 wrong or misleading statements corrected, 51 "Before you decide" rules added, live switches read and dated.
- Order processing entry rewritten for the reasons, the colours, the 03:00 buying day and the everything-bought table.

## 19 Dec 2026 — CS refund box: Send answers at once, the eBay work runs in passes; every CS box reads faster

- Owner, with a screenshot of six refund-box rows stuck on "Sending… ✓ all 6/7 checks passed": "check why it takes so long — refunds were instant until yesterday — and check the whole system; remove anything else that slows it".
- Cause: Send did its own work before answering: a 7-second read of the Midnight sheet, then three database trips per row, one after another. After that, the eBay work ran as one background job with a 30-second limit, no time limit on each eBay call and no way to pick up where it stopped. Tonight that job ran out of time and the rows stayed on "Sending…". A second press at 02:20 UK sent all six in 9 seconds. Each of the six refunds was paid once; none twice.
- Now Send claims the ticked rows in one database trip and answers in about a second. The eBay work runs in passes:
  - each pass works up to 4 rows at once, and every eBay call has its own time limit;
  - a pass that runs short of time hands its unfinished rows to the next pass;
  - a pass takes a row with its own mark (a conditional update), so two passes never work the same row.
- The money call is marked before it goes out. A row whose call went out without an answer is never sent again by itself: if the Engine records the refund the row shows SENT, otherwise FAILED with "press Send again: eBay is read first". A row that waited 15 minutes or 4 passes and never got as far as eBay is FAILED, with nothing sent.
- Every read of the box starts the next pass when a row is waiting. A two-minute cron tick (`csRefundBoxTick`) does the same when nobody has the page open. The page's watch after Send reads only the rows it sent (`lite`).
- The rest of the CS page: every box did its database reads one after another (about 120 ms each). Now they go out together:
  - refund box: the next-pass check and the unwritten-sheet retry run behind the answer;
  - step-in box: nine reads together, and its table check takes 2 trips on a new worker instead of 13;
  - cancellations box: one read per kind for all its requests, instead of up to three per request;
  - case board, post-order board, the month's money and the order earnings: each one's reads together.
- Live, warm reads, before → after:
  - refund box: 2.5–3.7 s → 0.6 s; its watch read after Send: 0.9–1.4 s → 0.25 s;
  - step-in box: about 4.5 s → 0.6–0.9 s;
  - cancellations box: about 4.3 s → 0.9–1.7 s;
  - case board (7 days): 2.3–2.7 s → 0.9–1.2 s;
  - post-order board (60 days): 2.3–2.5 s → 1.4–1.7 s.
- Tested off-line:
  - 85 refund-pass checks with a stand-in database, eBay and sheet (slow eBay, a pass that dies, two passes at once, the sweep);
  - 134 checks that the old and new box reads give identical answers on the same database, also with each table's reads failing in turn;
  - the 99 page checks still pass.
- Not changed: the case board (about 1 MB) and post-order board (about 0.7 MB) answers are large. Most of their remaining time is spent moving that much data.

## 18 Dec 2026 — CS Replacement: the pink row carries the variation the buyer bought

- Owner, on two pink replacement rows of a day tab: "the protocol and the details are right, but you are not putting the variation — put the variation of the product the customer purchased in its variation cell, so it is clear which variation goes; ensure it from now on and correct the ones already made, including these two".
- Cause: the case card's Replacement press always sent the Variation details cell empty. The order facts it reads (`returnsRowFacts`) never selected the order's variation, and nothing else filled it.
- Now `csCaseOrderFacts` reads the variation from the same live eBay order it already fetches for the address (`csLineVariation`). It uses the line of the enquiry's own listing, not just the first line of a cart order, and spells it exactly as the order sync spells it on the order rows: `[name:value,name:value]`. Two variations of the same listing are both named, each with its quantity. A listing without variations gets the words "No variation (single listing)", because a blank cell could not show that the Engine looked (the owner's second screenshot row was such a listing). If eBay is silent, the Engine's copy of the order is used, but only when it is that listing's line; otherwise the cell stays blank and the card says to check it.
- The press writes the variation into the tab's own variation column (`csVariationHeader`: "Variation details", or a hand-made tab's "Variation…"). The variation is also named on the card's action line and in the Management bell. The Replacement panel names it before the press ("Variation the buyer bought: …"), says when a listing has none, and shows red when eBay could not be read.
- Rows already made: `csReplacementVariation {dry}` (Management) reads each replacement row the card put on an order book, takes the variation live from eBay and writes it (or "No variation (single listing)") into an EMPTY variation cell only. The row must still be the replacement line (its order number and a "REPLACEMENT ORDER" title), the pink stays, and a cell the team filled is left alone. Each tab is read once, and a call stops after `budget_ms` and answers `next`.
- Tested off-line: 23 checks (the helper on single, cart, two-variation, no-variation and unmatched orders; the same spelling as the order sync; the column swap; the panel's three states and Undo). The earlier 45 page checks still pass.

## 17 Dec 2026 (night) — Supplier problems: the office-PC reader replaces the Chrome extension; alternative suppliers from AliExpress Choice

- Owner, after two extension reloads in an hour: "why do I have to keep updating your Free Shipping Finder? It stops every five minutes, gets blocked — a total failed way. I need smooth, headache-free functioning. I will sign you in to AliExpress in a Chrome; use that. And for every gone supplier find alternatives from Choice products: supplier rating 4.9, 5,000 sold minimum, not below 500 [reviews]." Agreed and built; the extension's eyes are retired.
- **The reader** (`C:\Users\mrhas\m98m-supplier-reader\reader.py`, scheduled task "M98M supplier reader hourly" at :20, hidden): Playwright drives the PC's own Chrome with a persistent profile signed in to AliExpress once (`open_window.cmd`). Every run asks the engine for the links due (`supplierReaderQueue`: never-read first, gone / no-UK links every 2 hours, the rest daily; 120 a run), opens each product page like a person (6 s to render, 4-7.5 s between pages, never a burst) and files each reading as it goes (`supplierReaderReport`): page there or not, ships to the UK (`.dynamic-shipping-unreachable` = cannot), stock, price, star rating, reviews, sold, store and its positive-feedback %, Choice. A reading is stored on the link (`eyes_*`, `eyes_meta` JSON) and folded into its state exactly as the extension's were (the reader's word outranks the engine's page check; BACK rings the bell with link number and stock).
- **Alternatives** (`supplierReaderAlts`, table `supplier_alts`): for up to 3 listings a run whose supplier is gone with no live link (best sellers first, not hunted in the last 3 days) the reader searches AliExpress for the listing's title and takes the products AliExpress shows beside the dead supplier ("More to love"), opens up to 10 candidate pages and files every one with its figures; `passes` = rating ≥ 4.9 AND sold ≥ 5,000 AND reviews ≥ 500 AND ships to the UK. A pass rings a Management bell ("Alternative supplier found"). The card's detail row shows them (passing first, Choice marked), and Management / Ops Head / Team Lead / Admin press **link 1 / 2 / 3** (`supplierAltPick`) to put the product in that slot of the card's record — src `pick`, kept through every re-collection; the Sourcing page and the sheets are not touched.
- **Robot checks**: the search page showed a reCAPTCHA to a fresh profile. The reader never answers one: it stops the run, files what it read, the card says *Paused: AliExpress asked the reader for a human check* with the exact steps (open_window.cmd, tick the box, close), and Management gets one bell per hour of pause. Product pages read without a check.
- Auth: `auth: 'splkey'` — the reader's own key (`SUPPLIER_READER_KEY` secret or portal_config `supplier_reader_key`, set once by Management via `supplierReaderKeySet`), never the sync key; it opens the queue, the report and the alternatives, nothing else.
- Card: the *Read links in Chrome now* button and the extension loop are gone; a reader line says when it last ran, how many links it opened, how many came back, runs and links in the last 24 hours, and the pause notice. New chip **Alternative found · pick one**; a listing's row says "N alternatives pass the bar — press to pick". The card re-reads itself every 10 minutes while open. Pills now read "live" (the reader opened it) / "page exists" (engine only) as before, plus "picked".

## 17 Dec 2026 (evening) — CS page: Refund the buyer on not-delivered requests; approved refunds held by an open Item Not Received request; Remove beside Done

- Owner, on a red item-not-received request in the "Ask eBay to step in" box (eBay's own tracking: in transit; courier: NOT delivered, waiting at the pick-up point; Delivery Date and Delivery Status [missing]): "build me an option to refund the buyer — for this case and every such case you mark red from now on".
- Step-in box: a request that is open and not with eBay, whose order matches it, and whose parcel neither the courier nor eBay's own tracking shows delivered gets **Refund the buyer** (red outline, order earning on the button, what the buyer gets back in the hover), plus **Tick the N not delivered** and **Refund the buyer — N ticked**. A confirmation lists every request first; nothing goes to eBay before **Yes**.
- Engine `csStepInRefund` {refs, confirm:'REFUND'} (Management / Team Lead, at most 12 a press, four to eBay at a time). Each row is claimed (REFUNDING); eBay's request, the order and the courier are read again; then eBay's own refund on the request (Post-Order inquiry `issue_refund`, a FULL refund — eBay takes no amount there; eBay closes the request). Never twice (refund date + the claim). Nothing is sent when the parcel turned up delivered, money is already back on the order, or the request is closed or with eBay — the row says why. After the money: the row reads **Refunded in full — not delivered** with who and when, the Engine's record, the audit, a Management bell, and the refund on the account's RETURNS & REFUNDS tab (the order's row, else a new row) written behind the answer and again on the hourly tick. eBay's call is deprecated for 30 Jun 2027 (replacement: Order Inquiry API).
- An escalated request (now an eBay case) gets no Refund button: eBay has no seller refund call for a case — eBay decides it.
- Owner, on Midnight row 194 (an approved partial refund eBay refused, 400 "A post-transaction case exists on this order"): "watch it till the last moment — just before the final refund confirm the buyer has not opened an INR case anywhere; if so, highlight it on screen with your message; and next to Done give me a Remove".
- Refund box: `csRefundBoxInr` finds the buyer's item-not-received request or eBay case open on the order (the Engine's copy matched by item and buyer, the step-in box's rows, and — for a held row and at Send — eBay's own search by order number), each read live and matched to the order (an escalated request is followed to its case). The hourly build marks such a row **INR**: red, listed first, a red banner on the box with the message, left out of Send, one Management bell per row and request. Send reads it again the moment before the money and holds instead of refunding; eBay's own 400 answer holds the row the same way. When eBay closes the request the row comes back by itself.
- **Remove** beside Done ✓ on every unsent row (two presses): the row leaves the box as **Removed — no refund · by NAME**, Send refuses it, the hourly build leaves it alone, the reconciliation counts it as placed, and its Midnight SYSTEM RESULT says who removed it and when. **Bring back** under Cleared restores the status it had.
- Tested off-line before the push (sample rows, stubbed Engine): the red row, the message, Remove (first press only arms, second sends `{remove:[ref]}`), Refund → Cancel sends nothing, Yes sends `{refs, confirm:'REFUND'}` once.
- Owner ("Fix it here"), after row 194 was found set to Disapproved on the sheet while the box still offered it for Send: an unsent box row whose Midnight row no longer says Approved — Disapproved, or the APPROVAL cell wiped — is **taken out of Send** (status DISAPPROVED). The hourly build reads it from the same sheet read it already makes; Send reads the Midnight tab once more at the press (7 seconds at most — a busy sheet does not stop the press, the hourly read stands) and refuses such a row before anything is claimed. The row's own sheet row decides (an old Disapproved duplicate of the same ID does not), and an ID not on the current tab is left as it is. The box shows these rows in their own group **Taken out of Send** with the sheet's word and when it was read (and the buyer's request, if eBay showed one), never tickable, not counted as waiting; Done ✓ clears one in one press, Remove works as on any unsent row. The row comes back to its day by itself the hour the sheet says Approved again. The 23:xx note counts them.

## 17 Dec 2026 — eBay refunds in the Sales Analysis books, AliExpress refunds back into profit, refund history on the portal

- Owner: "eBay refunds are not in the Sales Analysis sheets, so the profit is wrong; the exact amount eBay cut, on the day of the order; cancellations do not count; AliExpress refunds are added to profit; show the refund history on the main dashboard: which buyer, partial or full, how much".
- New `apps-script/BooksRefunds.gs` (trigger `booksRefundTick`, every 5 minutes, each book about hourly): fills Returns on every day tab from 1 August 2026 with the net amount from eBay Finances, takes a sale cancelled after its day closed out of Sold, its fees and its AliExpress cost, and carries both through the Monthly Sheet, the Dashboard and the saved Overall Reports. It re-applies itself after the 7am rebuild. Modes: off / backup / dry / test / apply (engine `booksRefundMode`).
- AliExpress refunds: the team types them in the AliExpress refunds sheet (one tab per account); each is added to profit on its eBay order's own day, and a new tab `AliExpress Refund Recovery` in each book lists them by month, with the reason when one is not counted.
- Engine: `booksRefundFeed`, `booksRefundPut`, `booksRefundMonth`, `booksAliRefunds`, `booksRefundReport` (sync key) and `refundLedger` (signed-in roles). Feed checked against eBay Finances: equal to the penny, every account and month from August.
- Portal: card **Refund history** on Sales analysis and Business overview: totals, per account, and the buyer list with All / Full / Partial.
## 17 Dec 2026 (evening) — eBay Live Tracking: Supplier problems

- Owner's fifth word: "build the 12 Dec report's Supplier problems table (selling but supplier gone) into the tracking portal as its own card, the fastest-delivery way — with the three supplier links 1 / 2 / 3, watch them constantly, the moment a link is replenished notify us and turn the row green, saying which link came back and with what quantity".
- Card **Supplier problems** (d67ff9c) sits right under Fastest and slowest listings. Every listing that sold in the last 28 days (855 tonight, 1,989 links), with 7D / 28D / per week / 90D, its three links as pills (live / gone / no UK / not AliExpress / blocked / not read), Came back column, Last read. Show chips: Supplier gone · no live link (red rows) / Main link gone · a spare is live (amber) / Came back · 7 days (green) / No link on record / Not read yet / All selling; Account chips; Sold-in-28-days threshold 1 / 2 / 5 / 10. A row press opens the three links' full readings and the 14-day event history. A listing with no link shows its last AliExpress order number (owner's 16 Dec rule) where the order book has one.
- Links come from the Sourcing page's own chain (portal sourcing → items_facts sheet links → go-live link → hunt Product Link 1/2/3), the order book's AliExpress link filling an empty slot; the set is re-collected every 6 hours and listings that stop selling leave it.
- Engine eyes: `supplierLinkWatch` on the quarter-hour slot reads the public product page (a live product carries its title in the page head; a deleted one comes back blank). Two gone reads in a row = GONE; a gone link that reads live again = BACK → `supplier_events` row, back_at / back_qty on the link, bell + letter to Management and the Team Lead naming the link number and stock. Unread links first (best sellers first), links of listings in trouble every 2 hours, everything else daily.
- AliExpress rate-limits the datacenter after a burst (its slider page comes back as HTTP 200): the first 60-a-tick burst had 57 of 120 reads refused (17919c3). The watch now reads 4 at a time with a pause, stops the tick at the second refusal and cools for 20 minutes; a refused read is never called gone. Those links go to the Chrome eyes.
- Chrome eyes: the M98M AliExpress extension (v1.1.0 in `C:\Users\mrhas\aliexpress-free-shipping-extension`) now carries a background worker + a portal content script. With the tracking page open, every 2 hours (or on **Read links in Chrome now**) the page hands it the links that matter (`supplierEyesQueue`), it opens each in a background tab of the signed-in Chrome, reads title / ships-to-UK / stock count / price, closes the tab and the page files the readings (`supplierEyesReport`). A Chrome read outranks the engine's: it is what sets "no UK" and the stock quantity on a BACK. One-time: press reload on the extension card at chrome://extensions.
- By hand (Management / Team Lead): `supplierLinkCheck` {url, peek} reads one page now; {watch:1} runs a tick; {collect:1} re-collects; {requeue:1} puts rate-limited unread links back at the front (c81cfbe).
- **Proven the same evening, and it changed the design (021d738):** AliExpress keeps the page head of a product the seller removed or that cannot be sold to the UK — two suppliers the 16 Dec Chrome check found dead (the circuit tester, the cat toy) and the first link of Saif's thermal gloves (which draws "Sorry, the page you requested can not be found" in Chrome) all read "live" from the datacenter. So the engine's read now only says **page exists** (its own grey-green pill, Show chip "Page exists · awaiting Chrome read"); a Chrome reading is the judge, outranks the engine for good, and the engine can never turn a Chrome GONE into a BACK. Every link gets a Chrome read (never-read first, best sellers first; gone / no-UK links every 2 hours — where a comeback is seen; the rest daily), and the open tracking page keeps feeding the extension in batches of 40 with 45-second rests until nothing is due. First readings filed tonight: gloves link 1 gone (row amber, links 2 and 3 carry it), phone case link 1 live and ships to the UK (row green on the Live view).

## 17 Dec 2026 — eBay Live Tracking: Fastest listings

- Owner: "which of my listings reach the buyer fastest — best: 6-8 days at least 90% of the time and the rest by day 9-10; second best: 8-10 days; all accounts or one; press a listing and see its own delivered-by-day figures and how long each leg takes". New card **Fastest listings** under "Why a parcel is called will miss": every listing's delivered-by-day curve over finished order days (day 1 = the order day, UK; only order days whose day 10 is over; cancelled orders out; an order with a tracking number never delivered by day 10 counts against the listing). **Best** = at least 90% delivered by day 8 and every one by day 10; **Second best** = at least 90% by day 10. Boxes: Best / Second best / Both, All accounts / each account, last 30 / 60 / 90 order days, at least 3 / 5 / 10 / 20 orders. The table shows the share delivered by day 5, 6, 7, 8, 9, 10 and the typical delivery day; press a listing: its own curve against every listing's (dashed), the typical day of dispatch on eBay, first courier scan, arrival in the UK and delivery, the day-1 to day-12 shares, and the orders not delivered by day 10. Engine `trackingListingSpeed` (kept a day, rebuilt behind past 10 minutes, warmed with the board every 5-minute tick).
- First reading (60 days, 5+ orders): 373 listings judged, 41 best, 233 second best; every listing together 74% by day 8, 92% by day 10 (12,834 orders).
- Same night: the first kept copy had no titles — it was built by the 5-minute cron slot, where a dozen jobs share one invocation's subrequest budget and the title lookups failed silently. A build whose lookups fail is now never kept, a kept copy without titles is thrown away, and the warm moved to the light 2-minute slot (`ttListingWarm`, one KV read on most ticks, a build at most every ~10 minutes).
- Owner's second word (18f7a05): the tier is the day by which **every** finished order of the listing was delivered — **best** = all by day 7, **second** = all by day 8, **third** = all by day 9, **fourth** = all by day 10 (boxes Best / Second / Third / Fourth / All four; a new "Every order by" column; curve lines at days 7–10). The "orders placed … every listing together …" line folded into an "About these figures" drop-down. The Fastest listings card now sits above the folded cards and the "Why a parcel is called will miss" card moved to the very end of the page. First reading (60 days, 5+ orders): 4 best, 25 second, 66 third, 59 fourth.
- Owner's third word (a62f630): the card is now **Fastest and slowest listings**, with a Show switch — Fastest / Slowest / Both. Slow tiers on the same rule (the day by which every finished order was delivered): slow = all by day 11, slower = 12, slower still = 13, worst = 14–15, and "not all by day 15" (some past day 15 or never delivered). Every listing is judged to day 16, on order days whose day 15 is over. Slow side: columns day 10–15, red curve with marks at 11/12/13/15, worst first; "Every order by" shows the last delivery day or how many never arrived. First reading (60 days, 5+ orders): fastest 141 (4/25/64/48), slowest 203 (35/21/16/30 + 101 not all by 15).
- Owner's fourth word (c3c7674), **standing valuation**: "monitor every listing for ever, re-value at least twice a day — 00:00, 12:00 and 17:00 UK". The 2-minute slot now runs `ttListingRevalue` for every slot already passed today that has no stamp (a missed hour is caught up on the next tick; a stamp left running 15 minutes counts as missed): every listing is re-read over the last 30, 60 and 90 order days, the kept copies are replaced, and a snapshot of the day is written to the new `listing_speed_snap` table (one row per listing per span). Between valuations the figures still refresh every ~10 minutes. The page shows a "Since <last valued day>" row (Any / New / Improved / Worsened / Unchanged) and column (▲ improved · was day N, ▼ worsened, new, same ± orders), a "Dropped since …" fold for listings valued then but with no finished order in the window now, and the clock: "Re-valued 00:00 · 12:00 · 17:00 UK daily · last … · next … · figures refreshed …". First valuation ran 02:27 UK (stamped as the 00:00 slot), 39 s for the three spans; movement marks begin with the next valued day.

## 13 Dec 2026 — eBay Live Tracking: the page always opens

- Owner: "I pressed it ten times over half an hour and the page never opened". Cause: the page waits 12 s for the Engine; a board built from scratch takes 11-17 s, and the Engine only let go at 20 s. The page hung up first, and hanging up cancelled the build, so no build ever finished and every press started another from zero — the page sat on "reading…" for as long as the kept board was gone (it was kept only 15 minutes).
- Now: the last board is kept for a day and shown at once from any copy of the Engine, refreshed behind the answer when it is over 2 minutes old; a build carries on when the page hangs up; a board that truly has to be built says "being built" at 8 s (inside the page's patience) and the page's second ask gets it; the usual board (last 14 days, every account) is rebuilt every 5 minutes by `ttBoardWarm` (5-minute slot, at most one build and one KV write per 10 minutes). Refresh waits up to 8 s for a new board, else shows the last one.
- Measured after the fix: page open from a reload 2.0 s; the board itself 0.85-1.1 s; a span never built before 12.8 s on the first press, then instant.

## 12 Dec 2026 — Held for Seller Hub catches every buyer message eBay does not take (Tracking + CS)

- Owner: "put the Held for Seller Hub box on eBay Live Tracking too, so every message that fails is addressed there; going forward no buyer message may be lost". The box was already at the top of the Tracking page (11 Dec), but it only caught the 16202/20965 refusals: any other eBay error, a token or network failure, or a send the Engine was cut off in the middle of still ended as a plain "failed".
- Tracking (`trackingNotifySend`): EVERY message eBay did not take is now held (track_notify HELD, msg_held row) with its words, the reason and the Seller Hub order link; audit TK_NOTIFY_HELD. A later successful send of the same option closes the older held copy. The result line on the page names each held order with its reason and says nothing is lost.
- CS desk (`csShadowExecute`): every reply eBay did not take (any error, member message or return/inquiry thread) is held instead of thrown; audit CS_SHADOW_HELD. The auto thank-you closer holds a thank-you eBay refused instead of only noting it.
- Cut-off sends: a tracking message left SENDING or a CS reply left 'sending' for 5 minutes moves into Held for Seller Hub by itself (`heldSweep`, from heldMsgList every 2 min and the CS live tick), worded "look in Seller Hub first — it may already have gone". The CS send lock now carries its time (`sending <iso>`) so a stuck lock no longer blocks the enquiry for ever.
- Owner: "yes, add the older ones". One-off `heldBackfill` (Management, dry_run first): older FAIL tracking messages, newest per order+option, inside 30 days, not cancelled, and only when the order got no message after the failure. Run 11 Dec 23:45 UTC: 1 found and held (pokey_miami86, Sir Hasib, failed 10 Dec 19:12 on 16202); garyoz813 skipped (already sent from Seller Hub).
- Owner: "make it a drop-down: one line with the whole situation, the messages only when pressed". The box is folded to one line (how many wait, how many were cut off mid-send, how many eBay refused, "nothing is lost", press to see them); open/closed is kept through the 2-minute refreshes.
- Owner: "Tracking's box should show only tracking messages and Customer Service's only CS replies — the same messages were showing twice". Each mount carries data-hm-src (tracking | cs) and lists only its own; titles say "· tracking messages" / "· customer service replies". Build 20261212-0005: Tracking 5, CS 1.
- Owner: "fold the read / books lines into a small drop-down, in the free space after the Span row". The freshness strip is now a pill at the right end of the Span row ("● Reads & books · last read N min ago · details"; a stale books mirror still shows on it), opening as a solid drop-down panel. Build 20261212-0017.
- Owner: "the Where the parcels are bars as a drop-down with an arrow, one line otherwise". The journey graph folds into one summary line (orders · At the door · In the UK · In the air · In China · In the book only, each count and share) with ▸ / "see the bars"; the Issues strip stays open under it.
- Owner: "take the reads pill up beside Refresh — where it opens now the data is smudged; and put Span and Account on one line". The pill moved to the page header next to Refresh (its drop-down has a solid background); Span and Account chips now share one row (compact chips, a divider and an ACCOUNT label). Build 20261212-0026.
- Owner: "fold the lower boxes into drop-downs; put the header on one line". Header: eBay Live Tracking · About this page ▾ (the long sentence, as a drop-down) · Live tracking / Order rechecking / Wrong orders · (corner) reads pill · Refresh. Orders, Every box, Buyer messages, How this page is made are one-line drop-downs (▸/▾), folded by default; pressing any box opens Orders by itself, the "edit the messages" link opens Buyer messages; the self-check is its one line until pressed. Build 20261212-0225.
- Not held (by policy, shown with the reason as before): cancelled orders, orders older than 30 days, the same option already sent, a parcel with no reply of that number.

## 9 Dec 2026 (later) — eBay Live Tracking: 14 days, lists and replies at once, Edit + Save on every reply

- Owner: "it showed 13 days; make it 14". The page opens on 14 days (14 days … 1 day); a person who had 13 saved is moved to 14. The engine's default span is 14 days too.
- Owner: "when I press, the details come very late — make it instant". Measured: the four replies for 40 rows took 24 s+ (120 one-by-one reads) and timed out; now three reads in one batch. A pressed list landing on an engine copy that had no board waited 9-24 s for a build; the last board is now also kept in KV (`ttb:<span>`, written at most every 4 min) so any copy answers from it at once and rebuilds behind. The page asks for the replies every 0.4 s instead of 1.2 s, reads ahead every row of an open list (not only the rows on screen) and chains the next forty straight away. Measured after: Delivery failed list on screen in 0.8 s, all its replies ready in 1.6 s (was 24 s+).
- Owner: "beside the options an Edit, then Save; once saved that message is final for messages of that nature, and every later save replaces it". Every reply option has Edit (Management): the text opens for editing for this buyer; Save keeps it as THE reply for every parcel of that scan kind (`tk_reply_tpl`, `trackingReplyTplSave`). Before it is kept, this buyer's own name, item, tracking number, courier, scan words, dates, chase date and scan list are turned back into {tokens}, so every other buyer gets their own; a parcel missing one of those keeps the standard text (and says why). "standard" brings back the built-in text (asks once in place: Yes, standard text / No). Saved options show "✓ saved text · date · who"; sends use the saved text. A saved text naming a refund or a replacement is refused (policy). Every save is in the audit log.
- The standard "what happened" reply began a sentence with a lower-case "the UK courier" when the courier was unknown; fixed.

## 9 Dec 2026 — eBay Live Tracking: copy lines, a reply per parcel from its latest scan, a 1–4 pick per buyer

- Owner: "Evri will not open the details without the buyer's postcode". Under each Evri (and Yodel) tracking link the buyer's delivery postcode now shows as text with a copy button. It is read once per order from eBay's own order (Fulfillment API, not the Trading call pool) and kept in `tk_order_addr`.
- Owner: "Royal Mail and InPost: the number again as text with a copy button". Every tracking link, any courier, now has the number under it as plain text with a copy button.
- Owner: "under each row, Options 1, 2, 3 (and 4) tailored to the nature of the latest scan". Under every parcel row (and every order card) the page shows four replies the engine writes for THAT buyer from the parcel's latest scan (`trackingReplyOptions`, `tkReplyOptions`). Scan kinds: with the UK courier ("Received by local delivery company", "Departed from destination country sorting center") → where it is now, scan date, 1–2 working days; out for delivery; failed attempt / recipient not at home → when it was tried, the courier's words, what the courier does next, how to rearrange or collect; address incorrect → the attempt plus a request to confirm the full address; waiting to be collected; delivered → where to look and that we are asking the courier for proof; held at customs; cleared customs; arrived in the UK; on its way to the UK; at the sending end; no scan yet; delayed; going back / refused; no tracking yet. Each kind has four: where it is now · full update (last four scans with UK times) · sorry for the wait · if it has not arrived by <date> (a chase date that buys time). A scan with no news for 4+ days adds that the courier does not scan every step and we are checking daily. Policy: buyer's first name, never a refund or replacement, signed Rebecca.
- Owner: "next to the select square, a box to pick which option that buyer gets; Select all stays; one option for all selected". Beside every tick: four boxes 1–4 (pressing one also ticks the row; an option's heading under the row picks it too). The message bar has "Reply for all ticked: 1 2 3 4" and keeps the saved messages as "or saved message" for ticked rows with no pick. Submit previews the first picked reply and the first saved message, with the count per option; Send now sends each row its own pick (`trackingNotifySend {scan:1, picks}`), stored as opt 11–14 so a reply is never sent twice to one order; the row's pill says "reply N". The text is rebuilt from the stored scan at the moment of sending. Nothing goes to a buyer without the press.

## 9 Dec 2026 — eBay Live Customer Service: order cards at once, proof in says-delivered replies, a box per day, Completed

- Owner: "the order card is pathetically slow". Measured: 27 s, of which 26.4 s was one eBay read (every message on the listing, `GetMemberMessages`). Now: the Engine keeps the last full read of each enquiry (`cs_lookup_cache`) and answers `csCaseLookup {fast}` from it (0.8 s), or from its own tables when there is none; the page draws that at once and the full read (eBay order, live parcel scans, listing messages) repaints behind it. The listing-message read asks for the last 60 days only, is kept per buyer+item for 15 minutes (`cs_member_cache`) and waited for at most 3 s (a slower one finishes in the background). The page reads ahead the next 8 cards in the list. Full read now 3-4.6 s; card on screen in under 1.5 s.
- Owner: "for says-delivered, the first reply must carry our proof: dispatched, received, delivered, with times". On a "Says delivered, not received" card the unedited suggested reply now opens with: dispatched (eBay's dispatch record, date and time, tracking number), received by the UK courier (named), delivered (date, time and the courier's own words), all in UK time; the "I am checking" holding line gives way to where to look (delivery photo, porch, safe place, neighbours). Never put into a reply being edited or already sent. A note under the reply says when the proof was read.
- Owner: "a box per day: how many orders came in, how many enquiries are unanswered; answered ones cleared". A strip of day boxes under the window boxes, one per day of the window: orders that day (engine `orders_by_day`, per account when an account is picked) and enquiries nobody has answered. Press a day to work it.
- Owner: "a Completed option beside Done · no send, with a confirm, then off my screen". **Completed ✓** asks once ("this buyer has been answered and nothing more is owed now"), then closes the enquiry (`decision = completed`, marked answered) and it leaves the screen and the counts; it returns by itself if the buyer writes again.
- Owner: "the order card's boxes on one line". The eight fact tiles sit in one row (4 on narrow screens), tighter, with the full text on hover.

## 8 Dec 2026 (night) — eBay Live Customer Service: thank-you notes close themselves, pending = unanswered only, Seller Hub's three boxes, move-to-kind learning

- Owner: "when the buyer's last message is only a thank-you or welcome, treat it as final: thank them, close it, keep it out of pending; bring it back if they ask something new". New engine rule (`csAutoClosers`, after every responder push; by hand `csAutoCloseRun`, switch `cs_auto_closer`): looks only at the newest message of each conversation and only when the WHOLE message is a courtesy (`csPureCourtesy`: thanks in any spelling, "love it", "same to you", season greetings, thumbs-up and other emoji, "refund has come through thanks", "positive feedback left"). Anything carrying a complaint, a question or a missing-part word is left for a person. It sends one short thank-you (RTQ, AAQ fallback) unless the team already answered, the note is over 48 hours old, our last message was already a closer, or it sits in a return / not-received thread — those close quietly. Never names a refund or a replacement; drops a name the buyer used for someone else. Audit `CS_AUTO_CLOSER`. First runs: 14 thank-yous sent, 120 closed quietly.
- Owner: "pending must show only conversations nobody has replied to, and drop the moment a reply is made here or on eBay". The two-minute watch now also reads each account's eBay **Sent** folder and marks a conversation answered (`replied_at`) when the team replies in Seller Hub; the counts skip conversations a later message has replaced.
- Owner: "three boxes like Seller Hub — Cancellations, Returns, Requests & disputes — with See details". New card above the queue: the three boxes (open, 60-day total, due within 24 h), Open / Everything and account click boxes, a row per record and **See details** that reads the record live from eBay (`csPostOrderDetail`, FULL field groups): status, IDs, type, reason, buyer comments, respond-by / resolve-by, refund, buyer, order, item, date requested, tracking, timeline and every field eBay holds. The hourly sync now also reads eBay **cancellation requests** (112 in 60 days). The research bar lists the buyer's cancellations / returns / cases with the same details.
- Owner: "a move-to option for wrong placements, which becomes learning; re-check the current ones". Every card carries click boxes for the 14 kinds (`csShadowMove`, table `cs_nature_learn`, audit `CS_SHADOW_MOVE`); the responder learns from them (`moves.json`, a message like a moved one is placed where the owner put it). 43 wrong placements realigned on 8 Dec.
- Owner policy: every conversation shows **all** messages, first to last, ours included, never starting from the buyer's message. Nothing folded; the responder's archive keeps every message it ever read.

## 7 Dec 2026 (night) — eBay Live Customer Service: whole conversations, the order on every card, 2-minute updates, pictures

- Owner: "show the whole correspondence from the very first message, whoever wrote first". Every open enquiry now draws its conversation from every source the engine has: the responder's history of every enquiry from this buyer about this item, eBay's own record of the listing's messages **in both directions** (the old read asked only for the buyer's questions, so a conversation we started was missing its first message), replies sent from this page and notes sent from the tracking page. First to last, a line per UK day, the oldest part folded only past 30 messages; other conversations with the same buyer sit folded under the order card.
- Owner: "put the research-bar result on top of every conversation, with the variation". Each card asks the engine by the enquiry itself (`csCaseLookup {case_key}`: its buyer, item and account, and the buyer's order for that item) and shows the same head as the research bar: product with the ordered variation, ship-to, where the case stands, the numbers, the journey and the scans (folded). A question before buying says so, with the listing.
- Owner: "update every 2 minutes; once a reply is sent from here, take it off my screen until the buyer writes again". New **Engine watch** (`csLiveWatch`, two-minute slot) reads each account's eBay inbox and turns a new buyer message into a card at once, under the same key the responder uses, so its suggested reply lands on that card on its next 15-minute round. eBay's Trading API allows the whole application 5,000 calls a day, shared with every other job, so the watch reads eBay's own count of what is left and spaces itself: every 2 minutes while there is room, slower when there is not, paused under the reserve, at least every 10 minutes in the UK night. The status line shows the pace and the calls left. Off switch: `cs_live_watch = off`. The page refreshes every 2 minutes (never redrawing a card being edited). **One card per conversation**: only the newest message of a buyer about an item is in the queue, so once it is answered from here the conversation leaves the screen and comes back by itself when the buyer writes again.
- Owner: "an option to attach pictures to a reply, and show the pictures customers send". Buyers' pictures are read from eBay (member messages and inbox messages, `media_json`) and shown as thumbnails in the conversation. A reply can carry up to 5 pictures: the page shrinks each to 1600 px, the engine puts it on eBay's own picture service (`csUploadImage`, UploadSiteHostedPictures with the enquiry's account) and the reply sends them as message media (`sent_media`). Not possible in a return/inquiry thread; the card says so.

## 7 Dec 2026 — eBay Live Tracking: days open at once, the UK courier's own page, and buyer messages from any list

- Owner: "the day options are very slow — whatever day I pick, its data should show at once". A day press used to re-ask the engine for the whole board (10-24 s once its 2-minute cache had lapsed), and a press during a background refresh was dropped. Now a day opens from the figures the board already holds (`cuts`), straight away; the engine answers from a board up to 10 minutes old and rebuilds it behind the answer; a press made during a read runs when that read lands.
- Owner: "once the local courier has the parcel, use InPost / Evri / Royal Mail, not the global tracking; the number should open that courier's page with the details filled in". The engine now keeps the UK courier the global tracking names (`track_trace.dest_cp`, from `destCpInfo.cpName`). Once a parcel is with the UK courier (national, local, out for delivery, delivered) its number opens **that courier's own page** with the number filled in (InPost, Evri, Royal Mail, Parcelforce, Yodel, DHL), with a small "global" link beside it; before that it opens the global tracking as before. Checked on two live parcels: Evri's own scans do reach the global tracking (same delivery, same minute), **InPost's do not** after "arrived at depot", and InPost's site sits behind a Cloudflare bot check, so the engine cannot read it — such rows say so and point to InPost's page.
- **Reads closest to the door first**: each hourly round reads 240-280 of its 400 inside its budget; it used to take the newest orders first, so the final-day parcels with the UK courier were the ones left to the next round. Now: never-read numbers, then parcels already in the UK, oldest order day first.
- Owner: "a Submit to eBay customer service option on every list — tick the parcels, send the buyers a delivery-delay message through the eBay API, from three options I save". New card **Buyer messages** holds three options (Management writes them; `{name} {item} {order} {tracking} {courier}` are filled per buyer). Every parcel list on the page (day groups, every drill, the Orders list) has tick boxes, "select all", the three options as click boxes (Option 1 the default) and **Submit to eBay customer service**: a preview of the exact text for the first buyer, then Send now. The engine (`trackingNotifySend`) sends an eBay member message about the item per order, skips orders cancelled on eBay or older than 30 days, never sends the same option twice to one order, logs every send (`track_notify`, audit `TK_NOTIFY_SENT`) and tells Management. Who may send: the people who answer buyers on the eBay Customer Service page. Kill switch: `tk_notify_live`. Sent rows carry a "msg" pill.

## 7 Dec 2026 — Peak lists: every listing gets a campaign of its own, and the switch limit that ran out by midday

- Owner: new listings gathered into Morning Peak were not playing. Two causes were found on the live list: **48 listings sat in no campaign** (Azhar Bhai 18, AZHAR ABRT 16, Amna Baji 13, Sir Hasib 1; 41 morning, 7 evening), and the peak switch's **ceiling of 20 changes per account per day ran out by midday** on Sir Hasib, Hafiza and Azhar Bhai, so some morning listings were never turned on and others were never turned off.
- **Own campaigns** (engine `adtPeakOwnCampaigns`): every open peak row whose listing has no pay-per-click ad gets ONE campaign of its own: cost per click, smart targeting, daily budget £5, max cost per click £0.20 (the owner's standard top bid), named `PK <item number> <title>`. The listing is added and the peak row is pointed at that campaign, so its hours switch that ad alone. Nightly at 00:05 straight after the new-listing rule; a campaign made before its listing's hours starts AT those hours (09:00 for the morning). Management runs the backlog by hand with `adtoolPeakOwnCampaigns` (`dry_run`, `probe`). Left alone: the two hand-worked accounts, the CPC blacklist, inactive listings, accounts whose live switch is off, and any listing that already has an own campaign on record. Stop switch: `adtool_job_peakown`. Record: table `adtool_peak_own_campaigns`, audit action `ADTOOL_PEAK_OWN_CAMPAIGN`.
- **Backlog done the same afternoon**: 48 own campaigns made, 48 listings added, 0 failed.
- **Switch ceiling 20 → 200** per account per day (the spend-rule stop keeps its own 60).

## 7 Dec 2026 — No advertising page in the company portal, except the Advertising overview

- Owner: "delete all advertising from the Operations Intelligence System, every department page, except the Advertising overview page, while keeping all data intact". The company portal's Advertising group is gone from every sidebar (Advertising tasks, Advertising signals, Ads command centre, Activated and stopped, Morning / Evening / All day Peak time, Marketing, Traffic, Live listings, Potential CPC, Keyword approvals), the advertising tool pages stay hidden, and the advertising pins left every pinned list; **Advertising overview stays pinned** under My desk.
- **Later**: Keyword approvals now stands in the /ads/ portal's Advertising group (its file joins the ads build), and Traffic is pinned again at the front of the owner's pinned list in the company portal.
- **Evening**: the Team Lead's portal had lost Ads command centre and the other advertising pages with this rule, and he needs them (owner: "restore everything removed from his page"). The rule now applies to the owner's own sidebar only (Management / Ops Head): every staff sidebar lists the Advertising group exactly as before, and the Team Lead's pins (Ads command centre, Product history) and the hunter's Product history pin are back.
- Nothing was deleted from the code or the data: the **/ads/ portal** is the same shell with the same files and shows every one of these pages exactly as before. Hidden pages remain routable by hash, so the Business overview's links into them keep working.

## 7 Dec 2026 — The Extras list acted on: 10 pages retired, 8 folded into their host pages, 5 kept

The owner went through the 24 pages under Extras and marked each one. Nothing a page showed is lost: a retired page's numbers already live on another screen, and a folded page is the same code painted inside its host.

- **Deleted outright**: Account KPIs (its KPI tools stay at the foot of the Business overview; the old Account report link now lands there), Daily report, Staff oversight, Team performance, Meetings, Daily agenda, Campaign watch, Wrong advertising, Dispatch, the old Customer service page. Where a file carried a second page (Returns & INAD, My performance, Live split, Sales analysis + VAT breakdown, Account report) only the retired block was removed. Links that pointed at them were re-aimed: the overview's "Campaign gaps" tile and link → Where each listing advertises; the staff-ledger fallback → My performance; "Letters · 48h" → Management desk; the Management desk's "Late right now" tile → eBay Live Tracking.
- **Folded as click-box sections** (`frontend/view-aa-fold.js` holds the FOLD / FOLDBAR helpers; the host keeps its own body under the first box, the other boxes paint the retired page's own render and init in place):
  - Management desk → **Alerts** tab (the Alerts centre, letters and sheet alerts, resolve and all). The triangle icon in the header and the "Price alerts open" / "Strict alerts unacked" tiles open that tab; roles without the desk still reach the page by hash.
  - Staff & accounts → **Shifts & hours** (the Rota: the week grid, shift hours, breaks, working days, the editor).
  - eBay Live Tracking → **Order rechecking** and **Wrong orders** (checkpoint cards, recheck notes, the stage forms, the wrong-order log). People who cannot see those pages see no bar.
  - Revision desk → **7-day revision**, **14-day review**, **Video revisions**, **Revision approval**; the desk's badge now carries the 7-day and approval counts those pages used to show.
- **Advertising (money)** stays exactly as it is in the /ads/ portal and is simply off the company portal's sidebar (still routable).
- **Kept as pages under Extras**: My reports (every staff member's checkpoints), Today's orders, Replacement orders, Refunds, Inbox.
- Sidebar lists in the shell pruned to match; `MGMT_EXTRAS` is now the five kept pages.

## 7 Dec 2026 — Sidebar: eBay Customer Service after eBay Live Tracking, 24 pages under Extras, the CS team reads both pages

- **eBay Customer Service now follows eBay Live Tracking** in the Orders group (owner: "bring eBay Customer Service after eBay Live Tracking"). The Customer Service team (roles CS / Customer Service) sees the same two pages at the top of its own Customer Service group instead; one entry per sidebar, never two.
- **Under Extras, for Management and Ops Head sidebars**: Account KPIs, Daily report, Alerts centre, Staff oversight, Rota, My reports (the checkpoints page), Team performance, Meetings, Daily agenda, Campaign watch, Wrong advertising, Advertising (money), Today's orders, Replacement orders, Dispatch, Order rechecking, Wrong orders, 7-day revision, 14-day review, Revision approval, Video revisions, Customer service, Refunds, Inbox. Staff sidebars are unchanged: an Order Processor still finds Today's orders and Dispatch under Orders, and My reports stays on every staff desk (the shell's checkpoint gate sends staff there). The pages themselves are untouched and routable by hash.
- **Access**: eBay Live Tracking lists role `CS` (Daniyal's role is literally "CS", so the page had never shown for him although "Customer Service" was on its list). eBay Customer Service opens to CS / Customer Service / Team Lead read-only: queue, drafts, study and case lookup; Approve, Send, Reject, Done, policies and the policy switches are hidden for them, and the engine's `csShadowMayRead` admits the same roles while `csShadowDecide` / `csShadowExecute` / `csShadowPolicySet` stay Management-only.
- **Later the same night**: the owner's pinned list now ends with **eBay Live Tracking** and **eBay Live Customer Service** together, right after Hunt approvals (the tracking pin moved from the middle of the list). The CS page is renamed **eBay Live Customer Service** (sidebar and heading). The CS team and the Team Lead have the page **in full** (owner: "no element withheld"): approve, send, policies and the policy switches, with the engine's `csShadowDecide` / `csShadowExecute` / `csShadowPolicySet` admitting the same roles; only the sending-key setup stays Management's.
- **Deletion safety**: a page's sidebar key drops out of every group automatically when its `VIEWS` block is removed. Two files carry more than their page and now say so at the top: `view-inbox.js` owns the shared 45 s poll (bell, badges, notifications, meeting banner; the Inbox page itself is the block in `view-truthInbox.js`), and `view-kpis2.js` exports `K2_MOUNT`, which the Business overview embeds. Files that carry two pages: view-agenda.js (Meetings + Daily agenda), view-recheck.js (Order rechecking + Wrong orders), view-cs.js (Customer service + Returns), view-kpis2.js (Account KPIs + Account report), view-performance.js (Team performance + Perf), view-reports.js (My reports + Reports grid), view-rota.js (Rota + Rules & SOPs), view-truthAds.js (Wrong advertising + Live split), view-zz-sheetTruth.js (Daily report + Sales analysis + VAT breakdown).

## 6 Dec 2026 — eBay Customer Service: the case lookup bars

- **Two search bars under the page header** (owner: "two search bars — the eBay order number, the delivery number — either one on its own or both, and under them everything the API has on that order"): *eBay order number* and *Tracking number*, Research or Enter. The case builds right under the bars.
- **The engine's `csCaseLookup`** resolves either number to the order through every table that links them (orders, the tracking traces, the mirrored order books, the sheet trackings, the processing rows), then reads: the order itself from eBay (Fulfillment getOrder and its dispatch records, with the account's own token — an unknown account is found by asking each), the parcel from the global tracking live plus the engine's own trace, the shadow's conversations with that buyer on every account, eBay's member messages on the listing (Trading GetMemberMessages), the buyer's message headers, the mirrored eBay cases / returns / item-not-received inquiries, the order books' rows, the listing's facts, and the buyer's other orders on every account with where each parcel stands. Reads only; nothing is written or sent.
- **The dossier**: item and buyer (ship-to address, phone, e-mail as eBay holds them), status pills (cancelled, eBay fulfilment and payment state, parcel stage and trouble, total, refunds, every tracking number anyone holds and where it came from); **Where this case stands** in plain sentences — delivered or not and when, the stage and its trouble, ship-by against the dispatch, eBay's promised delivery window against today, our 30-day window from the order date, unanswered enquiries, open eBay cases, refunds already made, the buyer's other orders, the book's Delivery Status; the numbers; the journey (ordered → dispatched → first scan → left China → arrived UK → customs → UK courier → local depot → out for delivery → delivered, each with its day count); every scan; every conversation with the buyer (each openable on the page, with the team's reply and how I would answer); eBay cases; the buyer's orders table; the books; the listing; and eBay's raw record in a fold.
- The action is on the shell's engine list (the first push answered "unknown action" until it was).

## 5 Dec 2026 — eBay Customer Service: the effort study permanent, windows and accounts, the 4-hour clock in numbers

- **The study is always on the page** (owner: "make it a permanent part, always on display"): *Replies per enquiry · what each kind costs us, and why* sits below the queue; the toggle button is gone. It is rebuilt from one compact row per buyer conversation of the last 60 days (account, kind, UK day of the first message, buyer messages, our replies, where it stands, first-reply hours, hours to close, reasons) that the responder now hands over on **every 15-minute tick**, not only the two-hourly long one — so *Unanswered* falls as the team answers.
- **Windows and accounts as click boxes** (the owner asked for a drop-down for accounts; the standing rule is click boxes, one per option plus All, so that is what is built): Today, 2–7 days, 2/3/4 weeks, This month, Last month, Custom (from/to date pickers); All accounts + the six, each with its count in the window. Windows are by the day the buyer first wrote, on the UK calendar. Every chart, number, reason, action and example on the study follows the same cut; pressing a kind, an account or a reason narrows all of it.
- **Enquiries by kind · where they stand** moved above the study (owner: "bring the fourth image up"), split Unanswered / Answered, not ended / Ended in one reply / Ended after 2+ replies / Ended without a reply, the colours explained beside it.
- **Replies per conversation, by kind** rebuilt as three plain bars — replies from us, messages from the buyer, closed in one reply % (the former diamond is now the third bar on the right-hand % scale) — with the legend and the meaning of the numbers in a panel at the side rather than inside the chart. Kinds with one conversation are left out.
- **How many replies each conversation took**: a new chart per kind, counts of conversations that took 1 / 2 / 3 / 4+ replies or none yet, totals in the side panel.
- **Account by account**: closed in one reply % and **not closed in one %** side by side (they add up to 100), plus replies per conversation; counts and unanswered under each account.
- **The per-day stacked chart is gone** (owner: "no need for the graph — explain its data in numbers: what percent we achieve, what percent fails the 4-hour clock"). In its place, *The 4-hour clock, in numbers*: answered within 4 hours %, failed the 4-hour clock % (with how late, typically), still waiting for a reply, enquiries in the window — and one line per day with the same figures, each a press that works that day, as the chart's columns were.
- **The tick runs 24/7 on the UK calendar, with catch-up**: the Windows task fires every 15 minutes from midnight for 24 hours; it starts a missed run as soon as the machine is available, and two new triggers run it one minute after logon and one minute after the machine resumes from sleep. Case days, "today" and the study's windows are all UK dates; Pakistan time is not used anywhere in the counts.

## 5 Dec 2026 — eBay Live Tracking: every number a box, the will-miss rules measured, hourly reads, a self-check

- **Renamed** *Tracking* → **eBay Live Tracking** (sidebar, page header).
- **Every number is a box** (owner: "every number in the boxes and tables must be clickable and open exactly that information, in place"): the figures in the order-day boxes, the day panel’s KPIs, both *Account to account* tables (every cell: delivered, in the UK, not in UK, no trk, alerts, at risk, will miss — per account), the *Day by day* table (every cell), the deadline card (the summary and every account’s figures), the journey bars and the self-check. Each opens exactly those orders right under the card it sits in (`numBtn` / `openDrill`: one engine call for that day or span, that account, that box; the list is grouped the same way as the Issues panel), with a close. The day-table row and the account rows open from their name cell.
- **Why a parcel is called “will miss”** (owner: "on what basis do you speculate the parcel will not deliver? if it has reached the UK, why would it not deliver in 2–3 days?"): a card after the deadline card states every reason, its threshold, the count now (a box) and the measured record behind it — the engine re-measures the last 45 days of delivered parcels every six hours (`ttEvidence`: where each stood at the start of day 7, 8, 9, 10 and at each hour of its final day, and whether it still made the door). **The rules changed on that evidence.** Before: final day after the 11:00 read and not local/out for delivery → will miss. Measured: of final-day parcels with a courier and not yet delivered at 12:00, about a quarter still arrived that day, and a third of all deliveries happen with no local-depot or out-for-delivery scan at all — so that rule was wrong one time in four. Now **will miss** = past the rule · day 9+ with no UK scan at all · in the UK with no courier scan on day 10 or day 9 afternoon · final day with a courier and not delivered by 20:00 UK. A new amber **at risk** tier (not counted): day 7–8 with no UK scan (day 8 measured only ~92% right — some couriers’ first UK scan is the delivery), day 8–9 morning in the UK with no courier, final day with the national courier after noon. The page prints the live measured figures beside every reason; none are hard-coded. Shown in the KPIs, the tables, the Issues strip and the “Every box” grid.
- **Scan times were eight hours early for every UK scan.** The global tracking’s `time` is the scan’s local clock read as China time for every event (a UK “Delivered 10:17 GMT+0” arrived as 02:17Z) — found when the delivered-hour histogram peaked at 04:00. The engine now takes `timeStr` in its own `timeZone` (`ttEventIso`); the stored UK-side milestones of rows read before the fix are shifted once by `trackingTraceRun {fix_tz:1}` (Management, flagged in `portal_config.tt_tz_fixed_at`). Delivered-on-day-N, the delivery curve, the journey chart and the clocks all move with it.
- **Hourly** (owner: "the data must update every hour"): the global tracking is read in a round every hour 07:00–21:00 UK (was 8, 11, 14, 17, 20), 400 numbers a five-minute tick, still 40 a call with a pause and never in parallel; the Apps Script mirror walks three older days per 15-minute tick instead of one, so the whole 14-day span is refreshed every hour (repo copy `apps-script/Registry.gs`; the editor copy must be updated by hand).
- **Days counted on the UK calendar** (night of 5 Dec): the hourly reads at 23:00 and 02:00 UK showed the will-miss count go 99 → 59 with not one delivery — the 40 “final day, not delivered by 20:00” parcels had unflagged at UK midnight. The judge counted a parcel’s day on the books’ Pakistan clock (five hours ahead), so “day 10 at 20:00 UK” fell on the eve, lapsed at midnight and turned to “past” at 19:00 the next day, while the measured record (`ttEvidence`) had always counted UK days. The engine now counts the age on the UK calendar too (`ttUkYmd`: day 1 = the order’s day tab, day 10 the final day, hours = UK hours of that day) and answers `today_uk`; the page uses it for every “N days” label, the day panel’s day number, the journey and the deadline card (“Final day today” now means the UK day). The span and its day tabs stay on the books’ Pakistan-clock day. The self-check card moved to the end of the page (owner, 22:40); the 10-day deadline card moved up to sit straight after the order-day boxes, above the chart (owner, morning).
- **Self-check** (owner: "the numbers must be exactly right"): `ttAudit` rides every `trackingBoard` answer — the day boxes, the accounts and each day’s accounts add up to the total; every order sits in exactly one stage; delivered + in the UK + not in the UK + no tracking = orders; the will-miss and at-risk reasons add up; no yellow row is counted; no delivered parcel is marked will-miss; every counted order exists in eBay (warn, with the list); eBay-cancelled rows kept on the owner’s word (warn, listed); every eBay order is in some tab (warn, listed); the last read’s age and errors; stale and never-read parcels; the mirror’s age and each book’s newest tab; the time-zone repair. A card at the top of the page: green / amber / red, every check with its figures, “show the orders” where a check has orders behind it.

## 5 Dec 2026 — Tracking: one chart element, the deadline card, every issue a box

- **One chart element** (owner: "bring the chart under the day boxes, show it right to left, integrate the Combined card and the chart into one, the date on the side with the accounts next to it, the day numbers inside"): the Combined card is gone into the chart card, which now sits right under the order-day boxes. Its header carries the one-order-date picker and the account chips (the chart’s own: per-account cuts, no reload); the day numbers 1 … 13 sit above the chart; today is on the left and 13 days on the right; the 10-day wall stands after the 10-days slot with “past the rule” to its right. Press a number and those days are shaded on the chart and added together under it (the eight figures, the stack, the account table). The journey of one order date draws in the same place and honours the chosen account.
- **The 10-day deadline** replaces the two *Account to account* tables (owner: "a chunk of numbers, nothing more"): two panels — the orders whose ten days end today, and tomorrow’s — each account as one bar (delivered · in the UK · not in the UK · no tracking) with the delivered share, what is still to come and how many will miss; worst first; press an account and that day and account open at the top.
- **Issues**: “eBay orders in no day tab of the books” and “Cancelled (yellow) rows taken out” are highlighted and open their lists like every other box (the eBay ones from the ids the engine keeps per day).

## 5 Dec 2026 — Tracking: one order date’s journey, and Issues that open in place

- **One order date, its journey** (owner: "next to the first date give me a date option: I pick any calendar date and the chart shows that date’s orders and their 13-day journey so far"): a calendar date in the header of *Where each day’s parcels are*. Pick a date and the chart becomes that date’s orders followed day 1 … day 13 — each day’s four bars are where every parcel stood by the end of that day (delivered by then · in the UK by then · not in the UK yet · no tracking), from the rows’ own milestone times (first scan, left China, arrived UK, delivered). The 10-day wall stands after day 10, today is shaded, a summary line gives the count, the day today is, delivered share, in the UK, not in the UK, no tracking, will-miss and alerts. Press any bar and the day panel of that order date opens. “Back to the span” restores the day-by-day chart. Honours the account box; dates older than the mirrored books fall back to the eBay order list, as the engine already does.
- **Issues** (owner: "make these interactive — press one and its data comes up in front of me"): pressing an issue opens its orders right under the strip (courier alerts grouped by alert, will-miss by reason, delivered by the day they arrived), with a close. The foot list is no longer where they go.

## 4 Dec 2026 — eBay Customer Service: the issues board, Approve & send, Ignore for now, real charts

- **Kinds of enquiry on top** (owner: "bring every kind of issue to the top; I press 'Where is my order', see each account's count, press the count and all its cases open below with the replies"): every kind is a box with its total, how many wait for a reply, and one count per account; pressing an account's number opens every live case of that kind for that account, all of them, replies and all. The account boxes and the state tiles stay as the other ways in.
- **Approve & send**: Approve now means the Engine sends — one confirm, then approve + `csShadowExecute` in one go. When sending is switched off (`cs_shadow_live`) it approves only and the button says so. "Keep as my policy…" does the same with the policy saved first.
- **Ignore for now** (owner: "observation only — do not show it again until a new enquiry arrives on it"): `csShadowDecide ignore` stores `ignored_at` and the message count; the case leaves the queue and comes back by itself, flagged "back — the buyer wrote again", when the conversation grows. A "Set aside" tile counts them.
- **Charts** are ECharts now, the overview pages' library: enquiries per day stacked by state with the share answered within 4 h as a line (press a day); by kind, horizontal and stacked (press a kind); how the team answers, account by account, replies graded against the rules with the median hours to reply as a diamond (press an account). The account × kind grid is gone.

## 4 Dec 2026 — Tracking: the journey graph, the combined days, "will miss the 10-day rule"

- **Where the parcels are** is a graph now: every stage as a bar in travel order (door, UK, air, China, book only); each bar is a box.
- **Issues** strip under it: only the lit boxes (courier alerts, will-miss, eBay disagreements) with the order days they fall on. The full grids are folded at the end of the page.
- **Combined — 1 day to 14 days**: press a number, every order from today back to that day added together; all accounts or one; day-by-day grouped bars inside; account table.
- **Will miss the 10-day rule** (engine `late`): final day after the 11:00 read and not with the local courier; day 8+ and not in the UK; past the rule. A group in the day panel, a KPI, a table column, a red flag on the charts.
- The span chart is four bars a day side by side (delivered, in the UK, not in the UK yet, no tracking) with the delivered line on the right axis and the 10-day wall. The per-account bars in the day panel are a table with named columns (the "1!" was the courier-alert count).

# CHANGELOG

## 4 Dec 2026 — Tracking: the day panel, cancelled rows out, the eBay tally, a 20:00 read

- **Tracking** (owner, 4 Dec): press a day box and a **day panel** opens under the strip — the day’s tally (book rows, cancelled rows taken out, the eBay orders of that day, what is in eBay but in no tab), All accounts and each account as click boxes, a delivery curve (how many were delivered by day 1 … 13), a stage bar, and one group per place the parcels are (Delivered, Out for delivery, Local courier, National courier, Cleared customs, Arrived in UK, Left China, In China, Not scanned, No tracking, Courier alerts, Cancelled in the book) that opens to every order’s tracking. **Yellow rows** in the books are cancelled orders: the mirror reads the row colours (`cancelled`, `mark`) and the page leaves them out of every count. Every book row is checked against the engine’s eBay order record (found / cancelled on eBay / not in eBay) and the day’s eBay orders are counted beside the book’s. A fifth read at **20:00 UK**. The team’s Delivery Status column is no longer a count anywhere — delivered means the courier said so — it stays only as a side-by-side comparison. Charts: a stacked day chart of where every day’s parcels are. Mirror: `pushOrderBooksMirror` walks the newest 3 days each tick and one older day in rotation, so no run nears the 6-minute limit.

## 4 Dec 2026 — Tracking: what a courier alert is

- **Tracking mirror** (owner: “books mirrored 21 h ago — why were HAFIZA and Rabia not checked daily?”): the mirror had run once, by hand. Its call rode `pushSheetRowsHot`, whose time trigger is pinned to deployment **version 201**, so code added in the editor never ran from it. The mirror now has its own Head trigger `pushOrderBooksMirror` (every 15 min: newest 3 Pakistan days; once an hour: 14 days), installed by `installOrderBookMirrorTrigger()`. The date after each account on the freshness line is the newest day tab mirrored from that book.
- **Tracking** (owner: “explain what courier alerts are, their nature, how you noted them”): a **What a courier alert is** panel now sits under the courier boxes — one table of every alert with what it means, the exact courier wording the engine matches on (delivery failed, address problem, refused, returned, awaiting collection, delayed, held at customs, exception) and the three clocks that are the page’s own arithmetic (customs stuck, no movement, possibly lost, with the day counts read from the live rules). Every flagged order in the list carries a **Courier alert —** line saying which words of the courier’s latest scan, or which clock, raised it, so an alert can be checked against the scan history on the spot.

## 3 Dec 2026 — Tracking: the order books are the basis

- **Tracking** (owner): the page now counts from the accounts’ ORDER PROCESSING books, not from eBay. Every book’s day tab for the last 14 days (Pakistan-clock days, as the team keeps them) is mirrored into the engine every 15 minutes (`truthPushOrderBooks_` riding `pushSheetRowsHot` → `syncOrderSheetRows` → `order_book_rows`; the newest 3 days each walk, 14 days once an hour; Rabia Masood’s book via `ORDERBOOK_EXTRA_BOOKS`); the engine enrols the books’ tracking numbers and reads the global tracking for them. The day boxes 13 … 1 are the books’ days; each day’s table shows Orders and Rows in book (an order on two rows counts once) and names any account whose book has no tab for that day. The team’s own Delivery Status column stands as boxes (Delivered, Contact Customer / Late, IN UK, Custom Stuck …). Gone on the owner’s word: “late”, “any issue”, “not read yet” and the time-budget text — a parcel is “on day N of 10 with the courier”, never late; what stays is what the courier itself reports (delivery failed, address, customs stuck, no movement …). The account tables sit under day strips (press a day, see every account); the freshness line links every mirrored book. Engine: `trackingBoard` returns `mirror.books_list`, `book_rows` in every cut, `sheet_keys`, `day_accounts`; `ttSheetStatus` folds a number or a card note in the status column to blank.

## 3 Dec 2026 — Tracking: day boxes 13 … 1, four reads a day, every account a box

- **Tracking**: the Order days row is now the owner’s day boxes — “13 days · Fri 21 Nov” down to “1 day · today” (1 day = today’s orders; each midnight every day moves one place and the oldest leaves the span) — each box with its orders, delivered / in UK / flying / issues; press one for that day alone. Spans: 13 (default), 15, 20, 25, 30 days and Custom (from–to). Account boxes stand for every account the engine knows (not only those with orders in the span) and carry the count of the pressed box; the day-by-day table runs oldest first with the owner’s day numbers and highlights the pressed box’s column, as does the account table. “Needs eyes” is now “Any issue” with a plain explanation of what each issue box means; every listed order links to its eBay Seller Hub order and its global-tracking page. Engine: `trackingTrace` now reads every open parcel once per round, rounds at 8, 11, 14 and 17 UK (`portal_config.tracking_trace_rules.rounds`), and rides both the 5-59/15 and the 4-59/5 slots so a round drains inside the hour; `trackingBoard` takes `window: dN` (1–62), returns `all_accounts` and `round`; `trackingProbe` (mgmt) times one read of the source; `trackingTraceRun` takes `background`, `no_enrol`, `enrol_only`, `offset`.

## 2 Dec 2026 — Tracking page: where every parcel is, read three times a day

- **Tracking** (Orders group, pinned): the team's ORDER CHECK SHEET done by the engine. Every tracking number the accounts' eBay fulfilments carry is enrolled and read from the global tracking (global.cainiao.com, the same source and the same event wording the team reads by hand), then re-read every 8 hours until delivered (`trackingTrace`, on the 5-59/15 slot, 40 numbers a call, up to 320 a tick; `trackingTraceRun` by hand). The page counts the window's orders by order day and by account into click boxes — No tracking yet, Not scanned, In China, Left China, Arrived in UK, Cleared customs, National courier, Local courier, Out for delivery, Delivered — and the trouble boxes: Late vs rule (3/4/7/8/11 days, `portal_config.tracking_trace_rules`), Customs stuck, Delivery failed, Address problem, Refused, Returned, Awaiting collection, Delayed, Held at customs, No movement, Possibly lost, Exception. Windows: Today, Yesterday, Last 10 days, Last 30 days, Custom (to 62 days); a day row narrows to that day. Pressing a box lists its orders, worst first, each with its chain in plain words and its scan list. Engine: `trackingBoard`, `trackingOrder`; tables `track_trace`, `track_trace_runs`. Nothing writes to eBay or a sheet.

## 2 Dec 2026 — All day Peak Time: information only

- **All day Peak Time** now shows the listings with a live cost-per-click ad that are not on the Morning or Evening peak list (CPC only; a listing only in Dynamic or General is not counted), opening on every one of them, with *Best performing* as a filter. Nothing on it is decided by the system: the all-day spend limit, pause and rerun are switched off in the rule, the rule line says so, and the Rerun box and Paused-today box are gone from that page. The Morning and Evening rules are unchanged.

## 30 Nov 2026 — yesterday before eBay publishes it

- **Every day-window read** (the Peak-time overview on the three Peak pages, the Overview's own tiles, categories, cases, the Yesterday / 7 d / 30 d tiles of the command block): until eBay publishes a day's advertising report (about 08:05 UK the next morning) yesterday now carries each listing's last five-minute reading as the day's closing total, the rule the Ads command centre already used (`adtYdaySplice`, used by `adtDaySrc` and the command tiles). Before, yesterday read as £0 from midnight until the report landed.
- **Graph buttons on every Peak listing's bar** (owner, rebuilt on his word): three buttons beside CPC blacklist — *All-time daily*, *24 hours*, *Both graphs*. The graphs stay away until one is pressed; the pressed one shows that graph (or both) under every listing on the page, pressing it again puts them away. Each graph keeps its own window chips inside it. The dropdowns of the first build are gone.
- **The 24-hour chart under every Peak listing** (owner): drawn like the All-time daily chart — units sold green, ad spend red, the average per day white, the figure on every bar — over the 24 UK hours, summed across the window picked on its own chips (Today, Yesterday, One week, Last week, One month, This month), the listing's hours shaded; read per listing from the hourly roll-up (`adtoolHourWindow` now takes `item_id`).
- **Hour by hour on Today before 08:05 UK** (Overview and the Peak pages): with no ad reading of the day yet, the block draws yesterday's hours under a note saying so instead of sitting empty; today's figures take over as they arrive.
- **Peak pages**: the Hour by hour block waits for the Overview's chart code to load instead of staying blank, and says so if it never comes.

## 29 Nov 2026 — Price desk: the new list price on every row

- **Supplier sourcing**: every row of the *No supplier on file* table ends with Supplier 1 / 2 / 3 link fields and Save (Enter saves too). Each filled link goes through the portal's `sourcingSave`, which every reader of supplier links puts first, so it shows at once on All Account Listings, Product sourcing, the item card and the price desk; the row then leaves the missing list.
- **Price desk — the new list price follows the calculator** (owner): it was the list price scaled by what buyers had been paying, which fell under the price that clears the targets wherever buyers had paid more than the list price. Now buyers must pay the calculator's required price; with a sale discount in force the list price is that figure before the discount, otherwise it is that figure; never under it. The boxes say “so buyers pay £X after the N% sale”.
- **Product profitability merged into the Price desk** (owner): a *Profit & ads* tab carries the whole board (margin now, the sale event and the margin after it, profit after ads over 7 and 30 days, CPC a unit, the campaign, the verdict flags) with the desk's listing cell and Revise / Keep / End / Done on every row; the board's own boxes sit as a second row under the desk's and open the tab on their chip (*Active items* is the desk's Live listings and is not repeated); the standalone page left the sidebar (`window.PROFIT_BOARD.mount / load`).
- **Price desk — Done, clickable boxes, one page** (owner): a blue *Done* button beside Revise price / Keep / End listing; it asks once, records the decision with the suggestion that was done, and the row leaves the Revise list until the rules fail the listing again (a suggestion 5p or more away), with a *show N done* chip. Every box at the top opens its own list below (tab and chip) and lights while it shows. The table no longer scrolls inside a box of its own.
- **Price desk**: every new-price suggestion (the verdict's *list at*, the *or list at* under a too-high CPC, the line under each title and the card's own row) is now a blue box with what buyers must pay inside it, so it stands apart from the red verdict.
- **New listings join the Morning peak by rule** (owner): every night at 00:05 UTC (UK midnight, standard time) the listings made live the previous UK day go on the peak list at 09-13, switching themselves (`adtoolPeakNewListings` on the 00:05 slot, `adtPeakEnrolNewListings`); a listing already on the list, one a person removed before, a CPC-blacklisted one and the hand-worked accounts are left alone. `adtoolPeakNewListingsRun {days}` runs it by hand (Management); the 29 Nov backfill was then narrowed on the owner's word to listings live from 27 Nov to the minute (`adtoolPeakNewListingsUndo {live_from, live_to}` took the 26 Nov rows off, stamped so the rule never puts them back; the by-hand run takes `from_day` and `include_today`).
- **Price desk**: under every listing's title, the card's *New list price* figure (the list price scaled by the ratio that clears both targets, with what buyers must pay where the two differ); a row already on target shows its present price with “no change needed”.

## 29 Nov 2026 — order books hand their pasted tracking numbers to eBay themselves

- **Tracking from the sheet (owner, 29 Nov)**: the Order Processor only pastes the tracking number into the order book; every 15 minutes the book's own script (v3.6) reads the 'Tracking number' column of its last 14 day tabs and hands anything new to the engine (`sheetTrackingIntake`, its own key `sheet_tracking_key`), which sends it through `pushTracking` exactly as the Orders screen's *Upload to eBay* button does — no courier guessed, eBay's own recognition names it, the ledger keeps eBay's answer, Delivery Status flips to 'Tracking'. In auto mode the path never corrects eBay: the same number already on the order is *already*, a different one is *held* for a person, a cancelled order is never sent, an order not yet imported is *waiting*. Verdicts go back to the book (`_TrackingUpload`, a note on the cell for held/refused/invalid rows) and into `sheet_trackings` (`sheetTrackingRead` for the order chain, `sheetTrackingAdmin` by sync key). The button on the Orders screen stays as the fallback.

## 28 Nov 2026 — the spend rule's pauses no longer blocked

- **CPC blacklist** (owner, 28 Nov): a *CPC blacklist* button on every listing row of the three Peak pages. Blacklisting pauses every live cost-per-click ad now and, until a person presses *Take off the blacklist*, the peak switch, the reruns, the morning apply and the 00:05 resume all refuse to turn it on, it is never suggested and never a best performer (`adtool_cpc_blacklist`, `adtoolCpcBlacklist`, `adtCpcBlacklistSet`). A *CPC blacklisted* box after the overview tiles brings the whole list up.
- **Paused today box**: beside it, *Paused today by the spend rule* counts that page's listings the rule stopped today and, clicked, shows only them.
- **Hours picker**: five On at / off at slots always on show on all three Peak pages; an unused slot says so and comes alive when an hour is picked.
- **Hour by hour on the three Peak pages**: the Overview's Hour by hour block (money and orders per UK hour, own period picker defaulting to 30 days, own account chips) sits above the listings on Morning, Evening and All day Peak time, and its figures are that page's cohort alone (`adtoolHourWindow` takes `cohort`; the block is mountable with `opts.cohort / account / accounts / pageKey / def`, exported `wireHour`).
- **Supplier sourcing**: Yaseen Bhai and Rabia Masood are left out of every figure on the board (missing list, cost moves, feeds) until told otherwise (`SUPPLIER_DESK_EXCLUDED_ACCOUNTS`); the page says so under the tiles.
- **All-time daily chart shows today**: the chart under every listing (Product history, Ads command centre boxes, the three Peak pages) ends with today's provisional bar from the live Today so far figure, replaced by the finished day after the night's roll-up (`ADT_DAILY.withToday`).
- **Why a listing stopped at £2.28 reached £5.13**: the pause was *blocked* — the stop shared the peak switching's 20-a-day live ceiling per account, used up by the hour switches and the reruns by mid-morning, so 6 of the day's 7 stops sent nothing to eBay. Stops now have their own allowance (`ADTOOL_PEAK_STOP_CAP` 60 a day, counted over stop rows alone), the switches no longer count a stop, and a blocked stop is judged again every tick and its row written over when the pause goes.

## 27 Nov 2026 — Ads command centre: every listing's ROAS; tables moved

- **Ads command centre**: two new columns, *ROAS today* and *ROAS · window*, on every listing row (green at 5× or better, amber under, red where the ad brought nothing, a dash where nothing was spent; the credited revenue in the tooltip). The item column now takes a fixed share of the width, so the figures sit closer to the listing. The *Day by day* and *Account to account* tables are gone from the centre.
- **The spend rule per band, and the Rerun box** (owner, 27 Nov): a listing that spends its band's limit on ads in a day without a sale is paused by the system — morning hours £2.00, evening hours £3.00, advertised all day (off the list) £5.00 — and runs again the next day (the switch at its hours; the rule itself puts an all-day listing back on). Stopped on three days (the last seven), it goes into the **Rerun box**: held off until Management presses *Run again tomorrow* (`adtoolPeakRerun`, Management / Ops Head only), after which its stops count afresh from that day. Engine: `adPeakBandLimit`, `adPeakStrikes`, `adtPeakStrikesRead`, tables `adtool_peak_rerun` / `adtool_peak_rerun_sent`, `adtool_peak_stops.band`; the rule now runs every sampler tick; settings `adtool_peak_stoploss_gbp_morning/evening/allday`, `adtool_peak_strikes_max`.
- **The three Peak pages** now draw their listings as the Ads command centre draws its rows (today and the 14-day window side by side, the Product history box under each, no red), each with a 24-hour box (units and ad spend by UK hour over the last seven days, the listing's own hours shaded), the rule in force at the top, the Rerun box, and the hours / limit / strikes line under every title. *Peak time listings* left the sidebar (the route still answers).
- **Three new pages — Morning Peak time, Evening Peak time, All day Peak Time** (owner): the Peak time listings page's own code on three bands. Morning = the list's morning-hour rows (07-13, 09-13, 10-14) plus a panel of every active listing in no campaign, each with a one-click *Add at 09-13*; Evening = the evening-hour rows (17-22); All day = every advertised listing NOT on the peak list, the best performing first (50+ units sold through a CPC campaign with a CPC ad still live) and shown by default, a chip for everyone, Add to the list on each row. Each page's Peak-time overview tiles count that page's listings only (engine cohorts `peak_morning`, `peak_evening`, `all_day`; `adtoolPeak` band `allday` returns `all_day` with `cpc_units / cpc_live / best`). Nothing is added to the list by itself.
- **Where each listing advertises**: the page is now the chips and ONE list — All, Duplication, No campaign, CPC live, CPC paused, Dynamic — each showing only its own listings; *2 Campaign* is gone; the two standing notes moved to the Extras page (`window.WLA_NOTES`).
- **Where each listing advertises**: the *Where each item stands* and *Gaps* chips are replaced by an *All* chip (every active listing, on by default) and five states — *No campaign* (in no campaign), *CPC live* (CPC live, not Dynamic), *CPC paused*, *Dynamic* (Dynamic live, not CPC) and *2 Campaign* (live in both at once). One pressed narrows the list to exactly those listings, with its own count and its own full read; pressed again it lets go. Engine: `adtoolItemCampaigns` states `cpc_live / cpc_paused / dyn_live / both`, cards carry `kind`, rows carry `cpc_live / dyn_live / cpc_paused`, counts carry the four.
- **All Account Listings**: a *ROAS today* column after Ads 14d (live, coloured against the 5× target, today's spend and credited sales underneath; in the CSV export too). Engine: `activeListings` rows carry `ad_spend_today`, `ad_units_today`, `ad_rev_today`, `roas_today` for the campaign roles; revenue leaves with the earnings strip.
- **Ads command centre**: a *ROAS today · all accounts* tile (today's credited sales over today's spend, live, coloured against the 5× target) beside Spend today, and each account card now carries its own live ROAS today. Engine: `adsBoard` `combined.rev_today/roas_today`, `accounts[].rev/roas`.
- **Ads command centre**: a seventh tile, *ROAS under 3× · window*, counts the listings bringing back under £3 for each £1 of ad spend (on £3 or more spent over the window). Clicked, it narrows the board to them, worst ROAS first, each row red with its Product history box underneath, exactly as the Wasting £3+ tile does.
- **Advertising overview**: the *Account to account · spend / revenue / ROAS per day* table now ends the page.
- **Business overview**: the *Profitability* section is gone.
- **Business overview → Extras**: the *Organic vs promoted sales · settled days* card (promoted = eBay-attributed revenue in the nightly books) moved from the Advertising dashboard block to the Extras page, under the live listings.
- Engine: `adsBoard` rows carry `rev_today`, `roas_today`, `rev_14d`, `roas_14d` (stripped for spend-only readers; the column is then left out).

## 2026-11-26 - BUSINESS OVERVIEW, ALL ACCOUNT LISTINGS, PRODUCT RETURNS: the owner's five-part list

Business overview. Before Right now there is a sales bar chart: green sold pounds from the daily books
and blue orders counted on the UK trading day, side by side, over one month of days, with an account
picker and 52-week and 12-month views (the engine's new bizSalesSeries; empty buckets are noughts, and
the hint says where the books begin when the window reaches further back). After Account health the
Account KPIs page sits in full, painted by its own module (K2_MOUNT), with its own account select and
7/30/90-day chips; Apply at the top moves both onto the chosen account.

All Account Listings. Active listings is renamed All Account Listings, and each listing's meta line
carries Supplier 1, 2 and 3 beside eBay and History, from the item facts' three AliExpress links.

Product Returns. Item risk is renamed Product Returns. Under every listing, in the decision box and in
the table, sit its number, eBay, its Product history and every supplier link on file. A window picker
(All time, Today, Yesterday, 7 days, 30 days) cuts the list to the products with a count in the window,
sorts by it, lights its column and makes the per-account columns follow it (the engine now folds the
accounts per window). Every product has an acknowledgement box: who, when and a required comment, kept
by the engine per board and product (item_risk_ack, itemRiskAck), with Acknowledge all shown and a hide
acknowledged tick. The account dropdown reloads the board for that account as before.

## 2026-11-24 - LISTING DESK: Send back to a hunter, beside Take back and Delete

Owner: "when I open Details on the Listing desk, give me a second option beside deletion: send the listing
back to the hunters - Jahanzaib, Irfan and Ahmad by name. I pick one and resend them the product to work on.
Time-bound, two days at most, the time block selectable, two days by default, with one day of grace before
it shows overdue." The Details card now carries a hunter picker (the approved Product Hunters; the one who
hunted it is pre-picked), a Pakistan-time deadline box that defaults to and cannot go past 23:59 two days on,
and Send back to hunter. The reason box that Delete uses goes with it. New Apps Script action
`huntSendBackToHunter`: the hunt goes to REVISION REQUIRED with the note in Comments; the listing task is
deleted and its lister told (not back into Send to listers); any older open revision task for the hunt is
closed; a hunt_revision task lands on the chosen hunter with the chosen deadline and a bell. When the chosen
hunter is not the one who hunted it, the hunt moves to them (hunters' screens list only their own hunts) and
the original hunter is named in Comments and the activity log. Revising it returns it to the approval queue.
The one-day grace is the portal-wide quiet day (TASK_GRACE_MS), so it shows overdue only after day three.

## 2026-11-23 - LISTINGS ARCHIVE: two rows instead of 882, because the page gave up after 30 seconds

Owner, with Bilal's screen in front of him: the archive showed his own two September listings and
nothing else - "कोई पुराना डेटा नहीं पड़ा हुआ". The giveaway is in the screenshot: the **All listers /
Mine chips were gone**, and `laPaint` hides them only when `LA.mineOnly` is true - the flag the page
sets when the TEAM feed fails and it quietly falls back to `myListingWork`, the person's own work.

`listingArchiveEngine` was building the whole page in one answer: `SELECT *` over 882 completed tasks
(1.6 MB of `details` nobody draws), then the live supplier record for all 678 items in IN-chunks of 50
- about **73 D1 queries per page open**. Cloudflare's own analytics show the price: 779 invocations in
three hours ended `clientDisconnected`, wall-time P99 **30.02 s**, which is exactly the browser's
30-second abort. So every lister who opened the archive waited half a minute and was then handed their
own two rows with no error anywhere - and 21 Nov's Details work was never even reached.

**The list is now three queries** - users, provenance, and the completed listing tasks by name (never
`SELECT *`: `details` is up to 8 KB a row and the list draws none of it). It carries no record at all.
**The record for ONE row is read when the person opens it** (`listingArchiveRow`: the §8.2 hunt-form
pack plus that item's live supplier rows, six single-row reads), so opening a row costs what one row
costs. The view keeps the opened records for the visit, and a Refresh forgets them.

Also: when the team feed does not answer, the count line now says so - "N of your own - the team
archive did not answer, press Refresh" - instead of letting a lister read an empty page as the truth.

§8.2 unchanged: same 21-column whitelist, no cost or earning on this path, and a revision's own
details prose (management's reasoning, which carries profit and CPC figures) is still never returned.

Build 20261123-1750 · engine deployed.
## 2026-11-23 - LISTINGS ARCHIVE: the record itself was being stripped away, not withheld

Owner, 23 Nov: "item listers are not getting whole listing archive, refresh it." The archive's Details
panel (21 Nov) drew a shell - a hunt id, "Listing Update Pending", and whatever live supplier rows the
item happened to have (only 316 of 665 listings and 109 of 217 revisions have one). The listing record
itself never arrived. A listing task's details JSON is `{hunt_id, limited:{… the 21 §8.2 columns …}}`,
written that way by `huntAppendTask_` since the pipeline's first day, so THE PACK LIVES UNDER `.limited`.
`lstParseDetails` hands back the OUTER object (it only unwraps a `.listing`), and `lstLimited` then
indexed `hunt_id` / `limited` as if they were column headers: every one of the 21 columns came out empty
but the 'Listing Update' default. Measured over all 665 completed listings on the live mirror, the engine
was shipping **1.00 filled field per row where the stored record holds 15.60** - 664 rows have a title and
at least one link, and not one of them reached a lister. My tasks looked right the whole time because that
card renders the RAW details in the browser and digs into `.limited` itself, which is exactly why the owner
could see a full card on 21 Nov and point at it.

One law, one helper (`lstPack`), three callers: `listingArchiveEngine` (the team archive every lister
reads), `myListingWorkEngine` (the lister's own Assigned-listings card and the Listing pipeline, blank the
same way), and `listingTaskCard`, which had the unwrap inline and correct since this morning and now shares
the helper. `lstFamily` keeps its behaviour and uses the helper too. §8.2 is untouched: the pack is still
built through the 21-column whitelist, the stored packs carry nothing outside it (checked on all 735
listing rows), and no cost or earning field exists in this path - the Details panel still shows supplier
names and links only.

Engine-only change, no portal build: a lister presses Refresh on the archive and the record is there.
## 2026-11-23 - SEND TO LISTERS: every lister topped up to 12 at UK midnight

Owner, 23 Nov: "When I approve hunts and they go into the Send to lister box, every day at UK midnight
look at how many listings each of the four listers has. Whoever has fewer than 12, pick listings from the
box and send them automatically, each up to a total of 12 - if they have 6, send 6 more. Never more than
12 in a day." The engine's hourly clock now takes the tick that is UK midnight (the clock decides, so
summer and winter both land on 00:00 UK), once per UK day, and calls the Apps Script job `listerTopUp`
through the deployed /exec, up to four times while listers are still short and cards remain. The job
counts each lister's listing_new tasks still on their desk (Pending, Working, Updated - a submitted one is
waiting on us, as the Send page's own workload boxes count it), deals the Pending-send cards oldest first,
one per lister per round, round the listers under 12, and sends each through the same core the Send
button uses (`huntSendCore_`, split out of `actionHuntSendToLister_` with no change to the click path):
same task row, mirror pushes and bells. Picks are what the page pre-selects: the hunter's account when it
is one the rotation allows, else accounts dealt round-robin skipping Rabia's and Yaseen's and any paused
one; the hunter's campaign pick when it is a known type, else '100 % Strong '; the deadline two days on at
23:59 PKT with a Sunday moved to the Monday. Task `assigned_by` reads `system:lister-top-up`; the night's
result lands in `sync_state` (job listerTopUp, account @last) and the ACTIVITY_LOG as LISTER_TOP_UP.
Listers = approved Item Listers and the Listing Manager, the Send form's own list.

## 2026-11-22 - ENGINE: ebayVideoUpload carries the whole file in one piece (WINDOWS)

The first real video (Perfect Super Deals, 11 MB) showed eBay does not take pieces: the create answered
201 with a video id, then the first 6 MB piece sent with Content-Range came back 400 190007
"Content-Length 6291456 cannot be less than video size 11516628" — the upload endpoint wants the whole
file in one request. The piece cap rises from 8 MB to 16 MB decoded so a normal listing video rides one
request with no Content-Range; 16 MB is the isolate's memory line with the base64 envelope and the
decoded copies in memory at once. The create now refuses a size over 16 MB so no empty media record is
left behind for a file the route cannot carry; a longer video needs a route that reads a raw body.

## 2026-11-22 - ENGINE: upload a listing video through the API (ebayVideoUpload)

Owner: "I will upload the video in the chat and you upload it on eBay — make a route." New sync-keyed
route `ebayVideoUpload` with three ops: **create** (declares the title and the file's exact byte count,
returns eBay's new video id — eBay answers 201 with an empty body and the id in the Location header,
so ebayRestFetch now carries that header back; audited as EBAY_VIDEO_CREATE), **part** (the file
travels as base64 pieces of up to 8 MB inside the JSON envelope; a single piece that is the whole file
goes plain, several go in order from offset 0 with Content-Range), and **status** (the same media read
the video sweep has made since 31 Oct — PENDING_UPLOAD → PROCESSING → LIVE, or eBay's refusal with its
reason). Attaching the finished video to a listing is ReviseFixedPriceItem with VideoDetails.VideoID
through the existing ebayTradeCall; eBay's cap is 150 MB, UK marketplace supported, and the
sell.inventory scope the upload needs is already in the consents.

Owner: "my page has the Acknowledge option, Husnain's doesn't - fix that." His row was one of the
provisional ones read from the engine's ledger before the day's Sales Analysis tab exists, which had no
buttons because no Signals card existed to acknowledge. Those rows now carry the same three actions and
the same acknowledge-with-a-comment form. The engine records the acknowledgement itself (day, listing,
who, when, comment), the row leaves the list, and when the Signals card for that day and listing is
raised later the board acknowledges the card on the Signals side with the same comment, so nothing has
to be acknowledged twice.

## 2026-11-21 - AD TOOL: the Team Lead reads the Product history with item profit

Owner, asked whether the Product history boxes and page should open to Husnain with profit too:
"open them too". The ad tool's reads (the Product history page, the boxes under the command centre's
rows and the other adtool pages) now reach the Team Lead with their item-level profit. Account and
fleet profit still leave for every role outside Management and Ops Head, and the price desk keeps its
strip.

## 2026-11-21 - ADS COMMAND CENTRE: yesterday's negatives from the engine's ledger before the day tab exists

Owner: "went negative only shows products up to 19 Nov, not yesterday the 20th - why, and fix it." The
WENT NEGATIVE cards are raised by the Signals scan from each account's Sales Analysis day tab, and on
the 21st no account had a "20th November" tab yet (the scan answered "not connected yet" for all six),
so no card for the 20th could exist. The command centre now reads yesterday's negatives from the
engine's own day ledger when the feed holds no card for that day - the same per-listing actual profit
the Product history By period table shows - and lists them first, marked provisional, with the
listing's figures and its Product history box; the Signals card, with Acknowledge, replaces them when
the tab lands.

## 2026-11-21 - ADS COMMAND CENTRE: Husnain sees it as Management does

Owner: "why is this page not shown to Husnain as it is to me in his portal - fix that, so he sees the
Ads command centre as we see it." The Team Lead role now receives the command centre's board whole
(ad revenue, ROAS and the organic-versus-promoted split included) and the WENT NEGATIVE cards whole,
so the went-negative section with its figures and actions draws for him. This is the one named
exception to the rule that a Team Lead sees loss alerts and never earnings: the Product history boxes
under the rows, the Product history page and the price desk still strip earnings for the role.

## 2026-11-21 - BUSINESS OVERVIEW: Live listings move to an Extras page at the end of the sidebar; Staff performance moves to My tasks

Owner: "remove the listings from the Business overview, show them under an Extras title at the end
of the portal; the staff performance, move that to my tasks page". The Live listings table leaves the
Business overview and stands unchanged on a page of its own, "Live listings", in a new Extras group at
the bottom of the sidebar, with its own Refresh. The week's Staff performance block now sits at the
foot of My tasks, for Management only, drawn by the same painter. The overview no longer fetches
either feed.

## 2026-11-21 - BUSINESS OVERVIEW: each individual day's money, by account, in the dispatch block's format

Owner: "the data for each individual day shown as the dispatch block is - its sold and so on for that
day, by each account". In the Individual days view the Collective block now draws one block per UK day
of the window, newest first: the day's tiles (sold, order earning, Ali cost, ads, profit before ads,
the sheet's Actual, margin) and an account table with the same columns for that day. The window's
total is one line above the blocks.

## 2026-11-21 - BUSINESS OVERVIEW: the Individual-days dispatch clock keeps the Today format

Owner: "the details shown the same way as above for the individual days too - no change in the
format". In the Individual days view the dispatch clock now draws one block per UK day of the window,
newest first, each with the same three tiles and the same account table as Today's block, over that
one day; the window's own totals are a single line above them.

## 2026-11-21 - BUSINESS OVERVIEW: the dispatch clock goes day by day in the Individual view

Owner: "Individual days doesn't work, it still comes through with the collective combined data." The
first section of the page, the dispatch clock, was still one total for the window. In the Individual
days view it now lists every UK day of the window, newest first - came, processed, remaining, the
progress bar, and each day's accounts beside it - with the three tiles above keeping the window's
total. The engine's window pulse answers the per-day split alongside its totals.

## 2026-11-21 - BUSINESS OVERVIEW: Apply for the account, and Collective / Individual days

Owner: "Refresh doesn't work - change it to Apply so that when clicked the information is exclusively
for the account selected. I want both individual days' performance when clicking the days selection
and the collective combined data too - an option to select either." The Refresh button is now Apply:
choosing an account arms it and pressing it reloads every section for that account (all accounts when
none is chosen); with the account unchanged it is the refresh it was. A Collective / Individual days
switch sits beside the day chips. Collective is the page as it was. Individual days lays the chosen
window out day by day, newest first: the Collective block becomes a table of sold, order earning,
AliExpress cost, ads, profit before ads, the sheet's Actual and the margin per day with the window
summed underneath; Profitability adds an account-to-account table per day; the Advertising card lists
spend, revenue and ROAS per day. All of it from the daily books; today is the live overlay.

## 2026-11-20 - SIGNALS PAGE DELETED

Owner: "Delete Signals, no longer needed". The Signals page leaves the sidebar and the pinned list, the
signal pins no longer mount on Home, and the Business overview's link to it is gone. The feed itself,
the clock-in and clock-out taps in the top bar, the Customer service and Advertising department signal
pages, and the went-negative section of the Ads command centre are unchanged.

## 2026-11-20 - PRODUCT HISTORY: the recently-advertised chip strip is gone

Owner: "remove this from the Product history page". The row of recently advertised listing chips under
the search box, and the search call that filled it on every open, are removed. The search box and the
Matches table it answers with are unchanged.

## 2026-11-20 - SIGNALS: the advertising group leaves the Signals page

Owner, after the went-negative cards moved to the Ads command centre: "Advertising no longer needed,
signal delete". The Signals page, the home pins and the badge now leave out the whole advertising
group - went negative yesterday, worst CPC performer yesterday and wrong advertising - and the summary
line says nothing about them. The Advertising department's own signal page is unchanged.

## 2026-11-20 - PRODUCT HISTORY: best and worst times, under the hour-by-weekday grid

Owner: "integrate the graph bottom with best or worst time slots". Under the grid the page now says
outright what the two pattern blocks imply: the best and worst time slot by units a day (with the ad
spend of each), the slot that turns ad money into units best and worst, the three strongest hours of
the clock summed over every weekday, the hours in which nothing sold (or the three quietest), the best
and weakest weekday per date held, and the three hottest weekday-hour cells. All of it is read off the
slot rows and the grid already on the page.

## 2026-11-20 - PRODUCT HISTORY: the window selector, the weekday profile and the dates block are gone

Owner: "delete these graphs, no longer needed". The Patterns panel with its window picker (All time,
Last 28 days, This/Last month, This/Last week, month and week pickers), the Weekday profile chart and
table, and the Best dates of the month chart are removed from the Product history page. The time slots
table and the hour-by-weekday grid stay, over all time, each heading still naming the window it covers.

## 2026-11-20 - ADS COMMAND CENTRE: the went-negative listings move here from Signals, with pictures on every row

Owner: "show 'Went negative yesterday' not in the Signals page anymore but in the Ads command centre, in a
different background colour, presented the same way as the red rows' box, adopting the product image;
present that data before today's negative-going products, only those on which no action is taken; and
on the Product history page and the command centre show the image of each product." The centre now reads
the same Signals feed and draws every WENT NEGATIVE listing nobody has acknowledged yet as an amber row
above today's red rows, newest day first and the biggest loss first within a day: the row names the day,
the actual profit, the order earning, the raw profit and the ad fees as the card did, the board's own
columns fill in where the listing is on today's board, and underneath sits the same box as a red row (By
period, All-time daily with its Day / One week / Last week / Week / Month tabs, Where its ads sit) with the
card's one-tap actions and the acknowledge-with-a-comment form, which takes the row off the list and logs
it exactly as the Signals page did. The Signals page and the home pins leave those cards out and say how
many are on the command centre instead. Every row of the board, and the Product history page head, now
carries the listing's picture from the item list.

## 2026-11-19 - ORDER BOOKS: a cancelled order stays in the sheet, painted yellow

Owner's rule of 19 Nov: every order is pasted into its day tab as it arrives; the moment eBay shows a
cancellation on it (a buyer's request waiting on us, or an order already cancelled) its row or rows turn
yellow and stay there as the record, so the processor does not order it and nothing is ever removed. All
seven automated order books' bound scripts carry the same cancellation watch now: each 15-minute sync also
reads the orders eBay changed recently, pastes a cancelled one it never saw, paints yellow, and un-paints a
request eBay later rejects. Rabia Masood's project was found empty and holds the full code now, still
awaiting the owner's go-live steps.

## 2026-11-19 - TRACKING UPLOAD: the courier is never guessed from the number again

Owner: "stop guessing DHL". The upload used to name the courier from the shape of the tracking number -
every JJD number went up as DHL, sixteen-digit numbers as Hermes, the rest as Other - and that guess was
what the shipping confirmation told the buyer. Since 1 Nov, 2,613 of 3,308 uploads said DHL; eBay's own
record of the same parcels says InPost Shops, Evri or Royal Mail. The push now sends the courier a person
picked in the portal when eBay's accepted list carries it (an exact pick from that list wins as typed),
otherwise Other, and eBay's own recognition names the courier on the order. After the push the fulfilment
is read back and eBay's answer is what the trackings ledger keeps, so the Orders screen's "carrier" label
and the tracking-fetch log show what eBay shows. The Messages tool has read the courier live from eBay
since 18 Nov, so buyer notes were already right; this closes the source.

## 2026-11-06 - ADVERTISING OVERVIEW: the hour-by-hour chart takes its own period bar

Owner: "develop the period option above the hour-by-hour graph - previous days and month data - the
graph changes to the period clicked". The hour panel now carries the same period bar as the other
advertising pages (Today, Yesterday, 3/7/14/30/90 d, this/last week, this/last month, custom) and its
own account chips (following the page chip until one is picked here). Today is the live five-minute
curve as before. Every other key is `adtoolHourWindow`: money and orders per UK hour from the hourly
roll-up (`adtool_listing_hour`), added up over the window, with the day count, the day-average in each
bar's tooltip, a note for days the roll-up does not hold (it starts 17 Sep 2026), and the published day
total beside it so money the five-minute readings never caught is named rather than dropped.
Verified live: Yesterday 209 orders / 230 units = the engine's own Yesterday tile exactly; spend lower
by the unplaceable part (published £612.33, in hours £542.88), now stated on the chart.

## 2026-11-04 - ACCOUNT TRAFFIC: the month-back comparison is its own block, not a dashed line

Owner: "red dotted line makes no sense, remove that - I want the same presentation duplicated with
last month's same-date stats." The dashed month-back marker inside every day bar and hour bar is
gone. Under the day rows a second block draws the same tiles (impressions, views, transactions, CTR,
conversion) over exactly the dates the tiles above cover, one calendar month earlier, and the same
two day rows on a SHARED scale with the rows above; the hour chart gets a second row of hours for
the same date a month back on the same scale. Tooltips still name the matching day/hour in the
other block. `trBarRow(label, key, word, rows, opt)` - opt.max / opt.vsOf / opt.today / opt.note.

## 2026-11-04 - BUSINESS OVERVIEW: the date chips drive the page

Owner: "Business overview page only shows data for today - Yesterday, 7 days, 30 days clicking
doesn't reflect any result." The chips only ever re-computed two sections far below the fold
(Collective KPIs, Profitability); everything on the first screen was pinned to today.

- Engine `ordersPulse` accepts `from`/`to` (UK trading days, capped at 92): the orders that came on
  those days and how many have been bought since, by the same cost-AND-order-number rule. Today is
  unchanged (live minute clock, backlog pile, yesterday line); a window has no backlog and no
  yesterday line. Memoised per window for 55 s like today.
- Overview: one `oRangeChanged()` for every chip/Apply click - the dispatch clock re-reads for the
  window and renames itself ("Orders - Last 7 days - the dispatch clock"), the Advertising card sums
  the day books per account over the window (Yesterday keeps the engine's own `ads_yesterday`
  rows), and the KPI/Profitability block repaints as before. A clock answer for an older window is
  guarded so a slow reply never paints over a newer click, and an engine build without window
  support says so instead of showing today's count under a 7-day heading.
- Sections that stay pinned say so in their hint: "Right now" (live today), "Today & yesterday".
- Same day, second pass (owner: ratings "Loading…", VAT "filling…", five funds rows "—"): the overview
  fired three `pageMetrics` register reads at once (8 s D1 scans each) and tipped D1 into "overloaded";
  `fundsSummary` then froze five refusals in KV for ten minutes. Shell `truthPage` now runs register
  reads one at a time per tab; the overview loads ratings on their own, retries each register read
  once and says what failed; `fundsSummary` keeps good rows, re-asks refused accounts within a minute
  (one retry on a D1 overload) and shows the last good figure marked stale instead of a dash.
- Third pass: err_log shows D1 "overloaded" refusals on every page at the engine's cron ticks (:00/:05/:15
  stack three slots). The request handler re-runs a pure read once after 1.5 s on that refusal
  (`D1_RETRY_READS`); every overview feed goes through `oFeed()` — staggered first load, ONE more try
  15 s later before a card says "did not answer"; the Collective block reads the register only (retry
  once) and falls back to the P&L brain only after that fails; the dispatch clock retries in 15 s.

## 2026-10-03 - TRACKING FETCH: a not-mine mark no longer hides the order from its owner

Two-day shadow test finding. Each AliExpress order is visible to exactly one of the four buyer
logins; the other three profiles mark it 'notmine' (mostly inferred from the order number's family,
without a visit). `tfIntake` stamped `tracking_pulls.last_checked_at` on every such mark, and that
stamp is the 12-hour re-ask throttle in `tfPullList` - so three sibling stamps hid an order from
its real owner for a day or more (order ...0195 / eBay 14-15235-89685: three not-mine marks, never
opened by m98mshop2, dispatched by hand). At the time of the fix 326 of 337 pending orders were
throttled, 179 of them only by sibling marks.

- `tfIntake`: a 'notmine' mark adds the login to `not_mine` and bumps `checks`; it never touches
  `last_checked_at` (NULL on first sight) and never replaces a real found/none `last_result`.
- Data repair after deploy: `last_checked_at` cleared where `last_result = 'notmine'`.
- Tests 41/41 (`M98M-Tracking-Sync/tests/engine-trackfetch.test.js`, 5 new).
- Also carries 8424733 (Tracking Fetch pushes pass `force_live`), inert while the gate is off.

## 2026-10-01 — TRACKING FETCH AGENT (fleet 07) — engine side, undeployed

The AliExpress → eBay tracking loop with no typing in it. A Chrome extension (repo
`M98M-Tracking-Sync`, v2) asks the Engine which orders still need a number (`trackingPullList`),
reads each order's own AliExpress tracking page, and hands the numbers back (`trackingIntake`).
The Engine matches on `orders.ali_order` and pushes through the existing `pushTracking`.

- New block `/* TRACKFETCH-BEGIN */ … END */`; tables `tracking_inbox`, `tracking_pulls`; index
  `idx_orders_ali`; routes `trackingPullList` / `trackingIntake` (own key: `TRACKING_KEY` secret
  or `portal_config.tracking_fetch_key`), `trackingInboxRead` (order roles), `trackingFetchSet`
  (Management); job `trackingInboxRetry` on the quarter-hour slot and in `runJobKey`;
  `backupDump` gains both tables; truth board gains `TRACKING_FETCH_HELD` (INFO).
- **Shadow by default** (`portal_config.tracking_fetch_live` unset). Held, never pushed:
  DUPLICATE (one parcel, two Ali orders), AMBIGUOUS (two buyers), HAS_OTHER (team's number
  wins), FAIL. No sheet is written from the block — `pushTracking`'s bridge write is the only
  one, as before.
- Written and tested (36/36 in `M98M-Tracking-Sync/tests/engine-trackfetch.test.js`);
  **not deployed** — the dash session had expired. Blueprint: `M98M-Tracking-Sync/BLUEPRINT.md`.

## 2026-09-01 — TRUTH UPDATE v2 (phases 0–6)

The whole portal moved onto a verified number register: one metric, one function, two
independent computation paths, provenance chips on every tile. Spec: `docs/TRUTH-UPDATE-v2.md`;
evidence per phase: `docs/TRUTH-UPDATE-PROGRESS.md`.

- **Money**: every £ figure = the sales-analysis day tabs' own columns (Σ Raw Profit, Σ VAT to
  HMRC, Σ True Order Earning) via the D1 sheet mirror; invented formulas ("0.8 ×", "20 % ×",
  estimates) deleted from every caption. Nightly penny audit.
- **Orders**: dispatch rebuilt on eBay's own open set (openSync, 5-min, complete-run guarded);
  LATE/DUE/AWAITING partition exactly; the five 39–93-day "late" ghosts were closed on eBay and
  left the board entirely.
- **Advertising** (WO-08): one `liveMembershipRow` definition; eBay per-ad `adStatus` synced;
  four-way split partitions ACTIVE exactly (SPLIT_SUMS_TO_ACTIVE, 15-min);
  MULTI_RUNNING corrected 391 → 25 (paused ads/campaigns/ended listings no longer count);
  CPC ✕ pause (`adsPauseListing`) — the portal's only eBay write, user-click only.
- **Management desk** (WO-02): Pending approvals + Management desk + Departments merged into
  one page (Waiting on you / Queues / Departments); old routes redirect; TASKS_OPEN_BY_DEPT
  verified 15-min.
- **Keyword docs** (WO-09): a listing newly live in a CPC campaign starts a 72 h clock → task
  for Zain (opens +72 h, due +96 h), four outcomes, searchable archive, follow-ups capped at 3;
  AS keyword sweep retired.
- **Hunting** (WO-11): AliExpress duplicate check (multi-link, short-link resolution) at the
  top of Product hunting + a submit-time block with logged Management override. Backfill:
  408/408 stored supplier links parse (100 %).
- **Inbox** (WO-12): DMs on D1 — thread list + unread by one indexed query, 30-message pages,
  optimistic send, 30 s delta polling; sheet archive mirrored in; participant-only reads.
  R2 is not enabled on the Cloudflare account, so attachments wait on DECISIONS #3.
- **Signals** (WO-13): 15-min re-evaluation auto-resolves alerts whose condition ended.
- **Cleanup** (WO-14): ~2,900 lines of replaced pages deleted (old account report, live
  listings, management desk, departments, advertising/wrongAds, kpis + dispatch sections);
  30-Aug truth machinery (bookFix / truthCheck letters / sirHasibMonthlyFill) off the nightly
  chain, callable by hand; docs SYNC.md + TRUTH-CHECK.md + NUMBER_REGISTER.md.

Deploys: worker `m98m-engine` (1 Sept 01:34 UTC), Apps Script v88 (same /exec URL), Pages
builds 20260901-00xx–01xx.

## 2026-11-06 — Overview hour chart: the overnight money, named
- `adtoolHourWindow` now returns `published.before_first_reading`: the share of eBay's published day total that was spent between midnight and the first reading (~08:05 UK), estimated as the carry's share of the sampled mass. eBay refuses a report task for a day Pacific time has not reached, so no hour before ~08:00 UK can ever hold ad money.
- The chart's gap note says so (owner: "between 1 am and 6 am I do not see any CPC deducted"): the ads run and charge through those hours; the money arrives as one lump with no hour. The live Today note says the same.

## 2026-11-06 — Overview hour chart: the overnight lump drawn as an estimate
- `adtoolHourWindow` returns `overnight` (total = published share + unpublished carry, and `arrivals` by the hour each day's first reading landed in). The page spreads each arrival over the hours before it, half evenly and half by those hours' orders, and draws it as hatched bars marked ≈ on top of the read money; Today does the same with the live carry.

## 2026-11-08 — Ads command centre: Today and Yesterday chips
- `adsBoard` takes `period` (today | yesterday). Today's window is the live table plus ad revenue from the five-minute readings; Yesterday reads eBay's published report, and until that lands (about 08:00 UK) the last readings of the day stand in, named as such on the page. Day chips now clear picked dates, Refresh keeps the window on screen, and every heading names the window in words.

## 2026-11-12 — Handover log: the shared brain of the two Claudes
- `docs/HANDOVER-LOG.md` added (WINDOWS). The Mac Claude (primary) and the Windows Claude (backup) each append one dated entry per change or finding, newest at the bottom, and push it with the change. First entry: the Windows backup set up from the 11 Nov package, the read-only keyed verification of 12 Nov, and two flags recorded for the Mac (`selfTest` 4 failed on 12 Nov; the 11 Nov sheet backup stopped at 23 of 49 tables).

## 2026-11-20 — Send to listers: the Send itself, 7-10 s → one TASKS text search
- `actionHuntSendToLister_` read the whole TASKS tab twice per send (the double-send guard, and `engineTaskPush_` re-reading the row just written) and made two sequential Google→engine hops. The guard is now a server-side TextFinder over the details column (`huntTaskHolding_`), `huntAppendTask_` hands back the row it wrote, and hunt mirror + task push go in one parallel `enginePostAll_`. The SLOW_ACTION ledger had every Send at 7.0-10.6 s.
- Page: a send no longer re-reads the archive, the heavy Sent list and the workload and redraws every card (which wiped the picks on the other cards); the card goes, the counts move, the Sent list gets its row, only the workload boxes are re-read.
- Backend code is saved in the Apps Script project (head); the web app still serves version 200 until a new version is deployed — the project is at Google's 200-version cap, so an old version must be deleted first.

## 2026-11-20 — Send to listers: three separate numbers per lister
- `listingLoad` also returns `revisions` (listing_revision tasks assigned to a lister) and `issues` (hunt_revision tasks a lister raised with Need info, i.e. listings sent back for issues), same 60-day window. Each lister box shows new listings received (listed / open), listings sent back for issues (still with the hunter), and revisions sent to them (open), under the waiting count.

## 2026-11-20 — Business overview: 3, 4, 5, 6 and 14-day chips
- `oRange` resolves any `dN` chip as the last N UK days ending today (same law as 7 and 30), so the dispatch clock, Collective, Profitability, Advertising and the prior-window deltas all follow the new chips through the one path.

## 2026-11-20 — Ads command centre: a red row carries its Product history
- Under every red row (£3+ today, no order) the board draws the listing's own Product history blocks in the page's order — By period, All-time daily (inline SVG, no chart library) and Where its ads sit — small enough to sit in one box with the row. Read per listing through `adtoolListing`, one after another, kept ten minutes.

## 2026-11-20 — Product history charts rebuilt as green / red / white bars
- Yesterday's behaviour and All-time daily (and the red-row copy in the Ads command centre) now draw units sold as green bars, the ad spend of that hour or day as red bars, and the average ad spend as white bars. `adtoolListing` returns `hour_avg_spend` (each hour's spend averaged over the days in the last 28 that hold an ad reading); the daily average is the 7-day mean of spend.

## 21 Dec 2026 — Order processing: the AliExpress cost beside every count

- Total AliExpress cost of the processed orders in the headline, each account card, the tiles, the day strip and above the table.
- Days are UK days, as the day tabs are; late-evening orders no longer read "Not in the book".
- A product link is no longer read as an AliExpress order number, so "Half done" shows only real half-done orders.

## 21 Dec 2026 — Order processing: cancelled cost, total cost, costs every 2 minutes

- Three money lines at the top: order cost, cancelled orders already paid for (quantity and amount), total cost. Account cards show the same when they have one.
- AliExpress costs and order numbers now come from the order books every 2 minutes (every 10 from 01:00 to 09:00 UK).

## 21 Dec 2026 — Order processing: orders by the day they were bought

- New box: a day's orders split into bought the same day, the next day and later, with quantity and AliExpress cost for each, per account, and the total.
- The buying day turns at 3 am UK, when the second shift ends, not at midnight.

## 22 Dec 2026 — Order processing: why orders were left, and the day's full spend

- Each account says why its remaining orders were not bought; cancellations show on the bar in the sheet's colour.
- The lower table is now everything bought on the day, for orders of any age, with each order day's quantity and cost and the day's total. Press a number to see its orders.

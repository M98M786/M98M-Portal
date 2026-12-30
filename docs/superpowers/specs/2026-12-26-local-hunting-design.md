# Local Hunting — design (26 December 2026)

Asked by the owner on 26 December 2026. The sample page was approved the same day ("this is perfect, build it") with the
rule changes written below. This document is the contract between the three parts: the Engine, the page, and the
collector on the office PC.

## 1. What it is, and why

A page in the Hunting group that finds products held by **UK wholesale suppliers**, proves each one on eBay UK, works the
profit with the company calculator, and lets the owner send the good ones into the normal hunt route
(Hunt approvals, then Send to listers). It runs by itself every day. AliExpress is not involved.

Why: delivery from UK stock in days, not weeks, and a second supply route beside AliExpress.

## 2. The owner's rules

| Rule | Value |
|---|---|
| Cost blocks (what we pay the supplier, delivery and VAT in) | £15 steps: 1 = £0.01–£15.99, 2 = £16–£30, 3 = £30.01–£45, 4 = £45.01–£60, 5 = £60.01–£75, 6 = £75.01–£90, 7 = £90.01–£105 |
| Profit | the Criteria of the Hunting page: £3 bar, £2–£3 an idea; our price = their delivered price + £2 to + £3; judged at + £3; better of CPC and General |
| Delivery | ideal within 3 working days; up to 7 is accepted; over 7 is not shown |
| Returns | 15 days is ideal; a supplier that takes back damaged or faulty goods only is accepted |
| What is shown | a product that fulfils **70% or more** of the rules (score 70+); the rest stays one click away |
| Violation risk | kept out: the Engine's policy study and brand words decide; brand = care, never in the main list |
| Never | a product we already list; anything not held in the UK |
| Stock | every product studied weekly; a watched product by its zone (section 6); a red or critical one raises an alert with a suggestion box |
| Demand proof | the Product Hunt page's decision brief (Terapeak, the listing's own sales history, its pictures, the life cycle, the ways to sell) is shown for every product, under that page's own rules |
| Suppliers | UK-wide, big and small, unit shops and website-only: found continuously, hundreds of them |
| Accounts | free trade accounts are opened by the agent; the owner types the password; the record of every account lives on this page, never a password |

## 3. Approaches

1. **Read supplier websites page by page.** Rejected: sites block robots (Go Dropship's robots.txt disallows everything and
   answered with a robot check), trade prices sit behind logins, and nothing here may work around either.
2. **Each supplier's own machine-readable catalogue** (chosen): the shop platform's public product feed where the
   supplier publishes one and its robots.txt allows it (Shopify, WooCommerce), and the supplier's own price and stock file
   once a trade account or an e-mail reply gives one. Polite, stable, carries stock.
3. **An aggregator** (Avasam and the like, a monthly fee): kept as a later source, the same file connector takes it.

Where each part runs: catalogues and eBay matching on the **office PC** (logins and files never leave it; it has its own
eBay application, the one the PC research tools already use, so the Engine's hunting budget is untouched); profit, score,
zones, alerts and the page in the **Engine** and the portal.

## 4. The score: how much of the rules a product fulfils (0–100)

Worked by the Engine from the filed facts and the supplier's passport. 70 and above is shown.

| Part | Max | Points |
|---|---|---|
| Profit by the company calculator, at their price + up_max, better route | 30 | bar reached 30 · idea 20 · £1 or more 8 · less 0. A cost that rests on an assumed parcel price or VAT basis is capped at 20 |
| Sales proof (the best-selling seller of the same product) | 25 | 5+ sold and 15+ a month 25 · 5+ sold and 5+ a month 20 · 5+ sold, slower 12 · 1–4 sold 8 · none 0 |
| Delivery (supplier's promise, longest day) | 15 | ≤3 days 15 · 4 days 13 · 5–7 days 10 · not known 5 · over 7: not shown |
| Returns | 10 | 15+ days 10 · fewer days, or damaged/faulty only 7 · not known 4 · none 0 |
| eBay permission | 10 | in writing 10 · the website says yes 7 · not stated 3 · refused: not shown |
| Same product | 5 | barcode, same photo, or a person's look 5 · the photo check's look 4 · still to check 0 |
| Stock | 5 | 50+ 5 · 20–49 3 · 10–19 2 · under 10 0 · in stock, count unknown 3 |

"Their price" = the delivered price of the best-selling seller of the same product; where no seller has 5 sales, the
middle delivered price of the sellers found. Only sellers of the same pack size count.

Kept out (column `hide`, never in the product lists): `risk` policy risk, `ours` a product we already list or hunted,
`refused` a supplier that refuses eBay or does not send single orders, `slow` delivery over 7 days, `over` cost above
£105, `oos` out of stock, `nomatch` no same product on eBay. A photo a person marked "not the same" leaves every list.
Brand or character named: flag `brand`, score capped at 60 (so it is not in the main list), listed under its own click
box, Approve closed. A "care" policy word (the Engine's policy study): flag `care`, the same cap, Approve open, the
advice shown beside the buttons.
Approve is closed while: the photo is still to check; the cost rests on an assumed parcel price or VAT basis; the
supplier is not confirmed to send single orders; the product leaves under the idea bar; a brand is named.

## 5. Data

### Tables (D1; created at their own site like `ha_jobs`; schema version and DDL hash move)

```sql
CREATE TABLE IF NOT EXISTS lh_suppliers (id, name, site, state, score, facts, edited, sig, updated_at, edited_by, edited_at)
CREATE TABLE IF NOT EXISTS lh_products (id, supplier, title, ean, prime_id, block, cost, their, best, pays, score, sold, pace, stock, zone, state, hide, flags, note, eye, hunt_id, listed_item, facts, sig, first_seen, changed_at, state_at, state_by)
CREATE INDEX IF NOT EXISTS idx_lhp_list ON lh_products(state, hide, block, score)
CREATE INDEX IF NOT EXISTS idx_lhp_sup ON lh_products(supplier)
CREATE INDEX IF NOT EXISTS idx_lhp_prime ON lh_products(prime_id)
CREATE TABLE IF NOT EXISTS lh_stock (id, day, stock, cost, PRIMARY KEY (id, day))
CREATE TABLE IF NOT EXISTS lh_log (id, at, kind, ref, note)
```
(The full statements are in `lhSchema` in the Engine.) `stock`: 0 = out of stock, -1 = in stock with no count given,
else the count.

- A row is written only when its `sig` (a hash of what was filed) changes. The Engine never writes a row that has not
  changed. Only candidates worth showing are filed (section 7): full catalogues stay on the PC.
- `lh_suppliers.facts` is what was found or filed; `edited` is what a person set on the page, and wins field by field.
- Product `state` (a person's or the product's own life): `new`, `short` (shortlisted), `skip`, `sent` (a hunt was
  submitted; `hunt_id`), `listed` (the hunt became a live listing; `listed_item`), `gone` (the supplier dropped it),
  `diff` (a person said the photo is not the same). What keeps a product out is the separate column `hide`.
- The stored judgement (block, cost, profit, score, hide, flags) orders and counts the lists; each row is judged
  afresh when it is read. The hourly pulse judges a slice again, every product at least once a day, and all of them
  from the start when a rule, a policy notice or a supplier fact has moved.
- Small running facts (last run, alerts already rung) live in the existing `hi_meta` under keys that start `lh:`.

### Supplier facts (JSON, every field optional)

`sells, city, kind, platform, group` · `ebay`: `written | site | unknown | no` · `ds`: `yes | unknown | no` (sends single
orders to our buyer) · `min_order` (text) · `dmin, dmax` (working days) · `deliv` (their words) · `parcel` (£ for one small
parcel, a number; 0 = free; null = not known) · `parcel_note` · `vat`: `inc | ex | unknown` · `ret_days` (number or null) ·
`ret_kind`: `any | faulty | none | unknown` · `returns` (their words) · `prices`: `public | login | file | none` ·
`connector`: `shopify | woo | file | none` · `account`: `none | open | pending` · `account_login` (the e-mail used,
never a password) · `account_at` · `mail`: `none | sent | replied` · `mail_at` · `risk` · `note` · `contact_url` ·
`src` (`report` or `discovery`) · `report_score`.

Supplier `state` (the funnel, in order): `found`, `written`, `replied`, `yes` (eBay yes in writing), `account`,
`connected` (prices read), `tested` (test parcels passed), `live`, and `out` (refused or unsuitable).

### What the PC files: `lhFile` (key-guarded like `hiEyeReport`)

```json
{ "run": { "at": "ISO", "note": "short", "calls": 812, "sources_ok": 12, "sources_failed": 1, "catalogue": 48210, "matched": 300 },
  "suppliers": [ { "id": "dkwholesale.com", "name": "DK Wholesale", "site": "https://…", "state": "connected", "facts": { } } ],
  "products": [ {
      "id": "dkwholesale.com:SKU123", "supplier": "dkwholesale.com", "title": "…", "url": "https://…", "img": "https://…",
      "sku": "", "ean": "", "brand": "", "pack": 1,
      "price": 6.20, "parcel": 3.50, "cost": 9.70, "cost_basis": "firm | parcel assumed | vat assumed | parcel and vat assumed",
      "stock": 120, "in_stock": 1,
      "prime": { "id": "364590000000", "url": "https://www.ebay.co.uk/itm/…", "seller": "", "price": 19.99, "ship": 0, "sold": 1005, "age": 1131, "dmin": 4, "dmax": 4, "img": "https://i.ebayimg.com/…", "title": "" },
      "twins": [ { "id": "", "seller": "", "price": 9.98, "ship": 0, "sold": 2, "age": 124, "dmin": 4, "dmax": 5 } ],
      "sellers": 4, "their": 19.99, "basis": "best seller | middle price", "catpath": "Pet Supplies|Dogs|…",
      "identity": "barcode | photo | eye | check", "self": 0 } ],
  "stock": [ { "id": "…", "stock": 14, "in_stock": 1, "cost": 9.70 } ],
  "gone": [ "id", "id" ] }
```

Limits per call: 60 suppliers, 120 products, 400 stock readings, 400 gone ids. `twins` at most 8, cheapest first, the
prime among them. `price` is the supplier's price with VAT; `cost` = price + parcel. `age` = days since the eBay listing
was created. `self` = 1 when the supplier itself is among the eBay sellers. The answer says what was written:
`{ suppliers: {written, same}, products: {new, changed, same, hidden}, stock: {written, alerts}, gone }`.

### What the PC asks: `lhQueue` (key-guarded)

Answer: `{ watch: [ { id, supplier, url, sku, zone, read_at } ], edited: [ { id, facts } ], eye: [ { id, sup_img, ebay_img } ],
ids: n, rules: { blocks_top: 105, file_from: -10 } }` (`file_from` -10, `LH_FILE_FROM`: a matched product is filed down to a rough loss of £10 an order, so one that sells well and does not pay here can be handed to the search for a cheaper source). `watch` = products in `short`, `sent` or `listed`; `edited` = the
passport fields people set on the page (they win on the PC too); `eye` = pairs whose photo still needs a look.

### What the page asks

- `lhDesk { tab, block, filter, supplier, q, page }` — Management, Ops Head. Answer:

```json
{ "at": "ISO", "fee_view": 1,
  "rules": { "min_profit": 3, "idea_profit": 2, "up_min": 2, "up_max": 3, "ad_cost": 2, "general_rate": 10, "show_at": 70,
             "blocks": [ { "b": 1, "from": 0.01, "to": 15.99 } ], "zones": { "critical": 10, "red": 20, "amber": 50 } },
  "status": { "last_run": "ISO or ''", "note": "", "stalls": [ { "k": "pc", "msg": "…" } ], "suppliers": 0, "products": 0, "catalogue": 0 },
  "blocks": [ { "b": 0, "label": "All blocks", "n": 0 }, { "b": 1, "label": "£0.01 to £15.99", "n": 0 } ],
  "tiles": { "show": 0, "proven": 0, "pays": 0, "ideas": 0, "under": 0, "check": 0, "brand": 0, "fresh": 0, "short": 0, "sent": 0, "skip": 0 },
  "rows": [ Row ], "total": 0, "page": 0, "pages": 1,
  "funnel": [ { "k": "found", "label": "Found", "n": 107 } ], "suppliers": [ Supplier ],
  "guard": [ GuardRow ], "guard_counts": { "critical": 0, "red": 0, "amber": 0, "green": 0 },
  "mail": { "state": "waiting", "note": "…", "batch": [ { "name": "", "ask": "" } ], "log": [ ] } }
```

  `rows`, `tiles` and `blocks` always come; `suppliers` + `funnel` with tab `suppliers` and `mail`; `guard` with tab `guard`.
  Filters: `show` (default: score 70+, state new or short), `proven`, `pays`, `ideas`, `under` (50–69), `check`, `brand`,
  `fresh` (every seller listed inside 30 days), `short`, `sent`, `skip`. 60 rows a page, best score first.

- Row:

```json
{ "id": "", "title": "", "url": "", "img": "", "block": 1, "state": "new", "hunt_id": "", "zone": "",
  "supplier": { "id": "", "name": "", "state": "", "ebay": "site", "dmin": 2, "dmax": 7, "ret_days": null, "ret_kind": "faulty" },
  "cost": 8.64, "price": 8.64, "parcel": 0, "cost_basis": "firm", "stock": 470, "in_stock": 1,
  "their": 19.99, "basis": "best seller", "lo": 21.99, "hi": 22.99,
  "at": { "cheapest": { "S": 9.98, "cpc": -2.49, "gen": -1.44 }, "their": { "S": 19.99, "cpc": 4.15, "gen": 4.23 }, "lo": { "S": 21.99, "cpc": 5.5, "gen": 5.39 }, "hi": { "S": 22.99, "cpc": 6.17, "gen": 5.96 } },
  "best": 6.17, "route": "cpc", "pays": "pays | idea | no", "need": 15.2, "cat": "Pet Supplies",
  "prime": { "id": "", "url": "", "seller": "", "price": 19.99, "ship": 0, "sold": 1005, "age": 1131, "pace": 26.7, "dmin": 4, "dmax": 4, "img": "" },
  "twins": [ ], "sellers": 4, "fresh": 0, "identity": "eye", "eye": "",
  "score": 88, "parts": [ { "k": "profit", "label": "Profit by the company calculator", "pts": 30, "max": 30, "why": "…" } ],
  "flags": [ "season" ], "pills": [ { "t": "ok | warn | bad | gold", "s": "Free delivery" } ],
  "can_approve": 1, "why_not": "",
  "brief": { "ans": "yes | care | no | wait", "pay": "yes | care | no | wait", "at": "ISO" },
  "lines": { "cpc": { }, "gen": { } } }
```

  `lines` (the calculator's own lines at `hi`, as `hiCalc` returns them) only with `fee_view`. `need` = the lowest price
  that leaves the bar. `pills` are the passport marks, ready to draw.

- `lhBrief { id, sale_pct }` — the same roles. Queues the Terapeak read exactly as Auto-fill does (`haTpQueue`), and
  returns `{ brief: <the huntBrief answer>, fill: { fields, src, keyword }, id }`. `fill.fields` are the hunt-form boxes
  that eBay and Terapeak can fill (as `huntAutofill` gives them). Nothing but the Terapeak job row is written.
- `lhDecide { id, act, hunt_id }` — `short`, `skip`, `undo`, `same`, `diff`, `sent`. Writes state, who and when.
- `lhSupplierSave { id, facts, state }` — Management. Sets `edited` fields (and `state`); the products of that supplier
  are re-scored at once.
- `lhStatus` is part of `lhDesk`.

## 6. Stock guard

For every watched product (shortlisted, sent to hunt approvals, listed):

- `fall` = units lost per day over the last 7 days of readings (a restock starts the count again);
  `cover` = stock ÷ fall (days), when a count is known.
- **Critical**: out of stock, or under 10 units, or under 3 days of cover.
- **Red**: under 20 units, or under 7 days of cover, or 60% gone in 7 days.
- **Amber**: under 50 units, or under 14 days of cover, or 40% gone in 7 days.
- **Green**: everything else. In stock with no count = green, marked "count not given".
- Read again: green weekly, amber daily, red every 4 hours of the working day, critical at every run.
- A product that enters red or critical rings Management once (once a day while it stays there).
- The suggestion box says what to do and with which figures: stop the listing now (critical); cap the eBay quantity at
  half the stock and switch to the backup supplier if one holds the same product (red); watch daily and ask for the
  restock date (amber). The backup = another supplier's row with the same barcode or the same eBay prime listing.

## 7. The collector on the office PC (`C:\Users\mrhas\m98m-local-hunting`, not in the repo)

One hourly hidden Windows task. Each run:
1. Registry: the 107 suppliers of the report, the discovery files, and the Engine's `edited` facts.
2. Catalogues due (weekly per supplier, spread over the week): `shopify` public product feed, `woo` public store feed,
   `file` (a supplier's own CSV or spreadsheet dropped in its inbox folder). robots.txt is read first and obeyed; a block
   or a 429 ends that supplier's turn until the next day. Into a local SQLite catalogue, with price and stock history.
3. eBay matching for products inside the blocks, newest and never-matched first, within a daily call cap (4,700 in one eBay day since
   30 Dec 2026, 3,500 before):
   one search by title (UK, new, fixed price), the full read of the best same-title sellers, pack size compared,
   "their price" by the rule, the photos compared by hash. A product is filed when it has at least one same-title
   seller, whether or not it pays, down to a rough loss of £10 an order (`file_from` -10, so that a cheaper source can be
   looked for; see section 10).
4. Stock guard readings for the watch list by zone cadence.
5. Photo looks for pairs still "to check" (the same look as the Hunting photo check).
6. `lhFile`, in parts. Then a one-line log. The Engine notices a silent collector (26 hours) and rings once a day.

## 8. The page (`frontend/view-localHunt.js`, key `localHunt`, Hunting group, Management and Ops Head)

As the approved sample, with: seven block boxes and "All blocks"; the tiles; the filter boxes; the table (Product ·
Their price · Sales · Market · Supplier · Cost & profit · Score · Decide); the detail (photo proof with Same / Not the same,
the decision brief drawn by the Product Hunt page's own code, what each price leaves, the sellers, the passport, the
score parts, fee lines for Management and the Ops Head only); Suppliers (funnel, passports, account record, edit box);
Supplier e-mails (waits for the owner's one-off yes); Stock guard (zones, suggestion boxes). Explanations are folded
behind "How it works" and "Rules of this page". View switches are click boxes.

**Approve** = `lhBrief` (if not already loaded) → `submitHunt` from the signed-in Management page with every box eBay
and Terapeak filled, plus: Product Link 1 = the supplier's product page, links 2 and 3 = backup suppliers when there are
any, Source Price = cost, the supplier's delivery, returns and stock in the Comment, and an `override_note` naming it a
Local Hunting product → `lhDecide sent` with the hunt's id. From there it is an ordinary hunt.

## 9. Not in this build (said, not hidden)

- Sending supplier e-mails: built after the owner names the sending address and approves the text and the first list.
- Our own sales pace in the stock guard: joins when the first Local Hunting product is listed.
- Ending or changing an eBay listing from the stock guard: the box suggests, a person acts.

## 10. The evening of 26 December: the owner's look at the labels, his second ask, and the independent review

**The owner, on a label that read "2–7 days · rule 2–4" and "Returns: faulty only · rule 15 days":** "This is not useful to me.
Show me what their return policy is and how long they take to deliver. Do not reflect my rules to me here." **And:** "If the
first supplier is not profitable, search further; someone must be selling it at a price where we are profitable. Search Google,
here and there. Build it rigorously."

### The supplier's own terms
- `lhSupSay(supplier)` makes two sentences: how long THEY take ("Delivers in 2–7 working days", "Delivers next working day",
  "Delivery time not stated yet") and THEIR return policy ("Returns: 30 days, any reason", "Returns: faulty or damaged only,
  within 14 days", "Returns: none accepted", "Return policy not stated yet"). Nothing in them compares with a rule.
- A row's first two `pills` are these, with tone `info` (a fact: no pass or fail colour). `row.supplier` carries
  `delivery_say`, `returns_say`, and `deliv` / `returns`, the supplier's own words (supplier facts, 200 characters each, filed
  by the collector from what the supplier's site says, typed over by Management). The score's delivery and returns lines use
  the same sentences. The rules themselves are stated in one place only, the page's "rules of this page" box.

### The search for a cheaper source
- `max_cost` on every row: the most a supplier may cost (unit with VAT + parcel) for the product to leave the profit bar at
  their price + the top of the band (`lhMaxCost`, the calculator's `hiCostFor` on the better of the two routes).
- List `seek` ("Cheaper supplier wanted"): live rows with 5 or more sold on eBay that do not reach the bar, best sellers first.
- `lhQueue.seek` (40 at most): those rows not searched in the last 7 days, and before them every watched row in the red or
  critical stock zone not searched today. Each: `{ id, supplier, why: 'profit' | 'stock', title, ean, sku, img, pack,
  prime_id, prime_title, prime_img, their, cost, max_cost }`.
- The PC searches, in order: every other supplier's catalogue it holds (same barcode, or same title confirmed by the photo
  check, same pack size); the registry suppliers that sell that kind of product are read first; the web, through the Claude
  command-line tool, for at most 15 products a day. A page found on the web is read again by the collector itself
  (`robots.txt` obeyed) before anything is filed. Nobody is contacted, no form is filled.
- What it finds is filed as THAT supplier's own product with the same `prime` (a supplier new to us is filed first, state
  `found`). The Engine ties the rows together by the eBay item: `row.others` (up to 4, cheapest first: `id, name, cost, best,
  stock`), `row.cheaper` (1 when one of them costs less).
- The PC reports each search in `lhFile` → `sought: [{ id, shops, found, web }]`; the Engine keeps the day and the figures
  (`lh_products.sought_at`, `sought`) and shows them as `row.seek`.

### What the independent review changed (all proven by probe before the fix, and held by tests after)
- **Ids.** `lhId` is exactly the collector's rule: lower case, every character outside `a-z 0-9 . : _ -` becomes one dash,
  nothing collapsed or trimmed; an id over 140 characters is refused, not cut.
- **`gone`** means "the collector no longer files this product, for whatever reason". Only a row still `new` leaves. A skip, a
  "not the same" and a watched row stay as they are; a watched product's stock comes from its own reading, never from `gone`.
- **Stock.** A filed 0 is out of stock unless `in_stock` says 1 in so many words.
- **A filing** writes its heartbeat first, says in `over` how many entries came beyond a cap (60 suppliers, 120 products, 400
  stock readings, 400 gone, 200 sought), and keeps a click made while it was being judged (state and look are worked in the
  write itself).
- **Judging again.** The hourly pass never stops going round: a twentieth of the products an hour (400 at least, 2,000 at
  most), from the first again at the end, and from the first at once when the rules or the policy notices change. A supplier
  whose facts moved has its products judged again in the same filing.
- **Policy.** Both titles are read, the supplier's and the eBay listing's, and the worse reading stands.
- **Backups.** One read for a page of rows, by the eBay item and by the barcode (`idx_lhp_prime`, `idx_lhp_ean`). A product
  we sent on makes its other suppliers read "ours"; they are the backups, so `ours` does not keep a backup out.
- **Watch list.** 800 at most: live listings first, then sent, then shortlisted; the one read longest ago first.
- **Sent → listed** looks at every sent row (1,800 at most), newest first.
- **Decisions.** "Same" takes back a "not the same". `sent` is taken only from new, shortlisted, skipped or already sent.
  New: `back`, "the hunt was rejected", moves a sent row to the skipped ones.
- **Letters.** A stock letter's reference carries the zone: red and critical on one day are two letters.
- **Search box.** 44 plain characters at most (the database refuses a longer pattern).
- **Ops Head** is not shown an e-mail address typed into a supplier's note.

### The cost, said once
`price` = what we pay the supplier for one unit, VAT included (a before-VAT or unknown price × 1.2, the latter marked "vat
assumed" until a person confirms the basis); `parcel` = one parcel as we pay it; `cost` = price + parcel. This is the figure
the company calculator takes for a supplier: it takes the reclaimed VAT off itself.


/* view-hunting.js — §8.1 the 33-column hunt · §4.2 the hunter's own calculator · §8/§4.3 the gate.
 * Views: hunting (Product Hunt Page) · huntQueue (Hunt approvals) · huntRevised (Revision returns).
 * 25 Dec 2026 (owner: "delete the old Product hunting page and every line of it; Product hunting 2 takes its place"):
 * the form is the second build (one-click auto-fill, Terapeak 30 d / 90 d / 2 y with graphs, source chips, Clear); the
 * first page and the file view-hunting2.js are gone. The page opens on the form; Department, the AliExpress link check,
 * My hunts and the violation study are closed boxes, opened by a click.
 * Backend: submitHunt · myHunts · huntQueue · decideHunt · policyArchive · policyCheck; engine: huntAutofill · huntBrief. */
(function () {
  'use strict';

  /* Column names, statuses, advertising types and account selections are backend and workbook
     vocabulary — they must match Config.gs HUNTING_COLS and Hunting.gs character for character,
     the live sheet's own misspelling 'E-Bey Caluclator + £4' included. */
  var HU_APPROVED = 'APPROVED';
  var HU_NOT_APPROVED = 'NOT APPROVED';
  var HU_REVISION = 'REVISION REQUIRED';

  /* The backup workbook HuntBackup.gs mirrors every hunt into (pending · approved · not approved).
     Reviewers only: it holds every hunter's rows and their profit figures, which §4.2 keeps away
     from hunters — and Drive would refuse them anyway, so a link on the hunting screen would be
     both a leak of intent and a dead end. */
  var HU_BACKUP_URL = 'https://docs.google.com/spreadsheets/d/14TbZlKmBHkawydJXjHif8xKCnYzA7-Wm-3rZOW8fBzI/edit';

  /* R7-5 (Hasib): "add some auto selected reasons of disapproving the product" and "give the
     option… what more required" — chips that compose the comment; free text welcome around them. */
  /* 5 Dec (owner): three more — the AliExpress-vs-competitor price gap, a margin too small to
     ever sell in volume, and the £4 profit principle — on both lists; the chips now sit folded
     under two buttons so the card stays short until a reason is wanted. */
  var HU_REJECT_REASONS = ['Profit too thin after fees', 'Breaks the £4 profit principle',
    'Profit too small — no chance of high sales', 'AliExpress price high · competitor price low',
    'Too many competitors', 'Sell-through too low', 'Branded item — VeRO risk',
    'Outside the £8–30 price window', 'Supplier delivery too slow', 'Already listed / duplicate',
    'Evidence links broken or missing', 'Seasonal window already passed'];
  var HU_REVISE_NEEDS = ['AliExpress price high · competitor price low — find a cheaper supplier',
    'Profit too small — no chance of high sales', 'Breaks the £4 profit principle — re-price',
    'Better images required', 'Need 3 working supplier links', 'Re-check the source price',
    'Selling price — margin too thin', 'Terapeak evidence missing', 'Competitor analysis incomplete',
    'Title needs rework', 'Description too weak', 'Category breadcrumb missing',
    'Confirm UK stock & delivery time'];

  /* Spec §4.3 names Product Hunter and Team Lead. REALITY WINS: the live 'Selected By' dropdown is
     Wahab · Noman · Fasieh · Irfan — two Order Processors and the Ops Head hunt too — and
     Hunting.gs HUNT_SUBMIT_ROLES accepts all five. Hiding the form from people the server accepts
     would break the real workflow, so the nav follows the server (which gates it anyway, RL-4). */
  var HU_SUBMIT_ROLES = ['Product Hunter', 'Team Lead', 'Ops Head', 'Management', 'Order Processor'];
  var HU_QUEUE_ROLES = ['Management', 'Ops Head', 'Team Lead'];   // §4.3 — Team Lead views, never decides
  /* 28 Dec 2026, night (owner: "yes, open them"): a hunter with the wide view has Hunt approvals and Revision returns in
     the sidebar, as the Team Lead has them: every card to read, nothing to decide. The Engine puts the two pages in the
     identity it sends at sign-in and says "wide" with it; nothing here names a person. (Hunt approvals was in every
     hunter's own page list already; Revision returns and the two counts beside them in the sidebar are what this adds.) */
  function huWideHunter() { return !!(STATE.user && STATE.user.wide); }

  /* Column X's dropdown, header-echo placeholder excluded (it is a prompt, not a decision).
     Only a fallback: huntQueue sends the server's own list and that wins. */
  var HU_ADV_TYPES = ['General Dynamic', '75% Low DYN', '80% Medium DYN', '85% Medium DYN',
    '90% High CPC LOW', '95% High  CPC PRO', '100 % Strong ', 'General 10%', 'General 5%'];

  /* Accounts and staff are BUSINESS DATA and are fetched from the signed-in backend, never listed
     here: this file is served from a public URL, so anything hardcoded would be readable by anyone
     (RL-2, RL-9). They also stay correct on their own — approve a lister or add an account in the
     registry and the pickers follow, with no code change. */
  var HU_ACCOUNTS = [];
  var HU_LISTERS = [];

  function huLoadPickers(afterFill) {
    api('accountList').then(function (d) {
      HU_ACCOUNTS = ((d && d.accounts) || []).map(function (a) { return a.account; });
      huFillDatalist('huAccList', HU_ACCOUNTS.map(function (a) { return { value: a, label: '' }; }));
    }).catch(function () {});
    api('assignableStaff', { roles: ['Item Lister', 'Listing Manager', 'Team Lead'] }).then(function (d) {
      HU_LISTERS = ((d && d.staff) || []).map(function (s) { return { email: s.email, name: s.name + ' — ' + s.role }; });
      huFillDatalist('huListerList', HU_LISTERS.map(function (l) { return { value: l.email, label: l.name }; }));
      if (typeof afterFill === 'function') afterFill();
    }).catch(function () {});
  }

  function huFillDatalist(id, items) {
    var el = $(id);
    if (!el) return;
    el.innerHTML = items.map(function (i) {
      return '<option value="' + esc(i.value) + '">' + esc(i.label || '') + '</option>';
    }).join('');
  }

  /* The 24 columns a hunter fills. The other nine of the 33 are portal-owned (Selected By,
     Approval Status, Comments, Date Added, Account Selected, Listing Status, IMAGE, Our Profit,
     ROI) — submitHunt throws if the form sends any of them, so they are absent by design. */
  /* 25 Sept (owner): the data-taking follows the 37-column workflow, stage by stage, and every
     box carries bullet points on HOW to gather that data — written where the hunter types it.
     Portal-owned columns (Date Added, Selected By, Account Selected, Approval Status, Comments,
     Our Profit, ROI, IMAGE) are noted in the stage hints, never asked for. */
  var HU_SECTIONS = [
    { title: '1 · Product Discovery', hint: 'Date Added and Selected By are stamped by the portal', fields: [
      { col: 'Main Keyword Terapeak link', label: 'Main Keyword', wide: true,
        how: ['The 2–4 word phrase a buyer actually types — "milk frother", not a whole title.',
          'Take it from the best-selling competitor\'s title on eBay UK.',
          'Use this exact phrase for Terapeak and the competitor counts below.'] },
      { col: 'Title', label: 'Product / Title', wide: true,
        how: ['The intended eBay listing title — up to 80 characters, main keyword first.',
          'Build it from the top three competitors\' titles; never a brand name on an unbranded item.',
          'The lister lists under this title and the duplicate check runs on it.'] }
    ] },
    { title: '2 · Initial Screening', hint: 'Account Selected is chosen by Management at approval', fields: [
      { col: 'Category', type: 'area',
        how: ['The eBay category breadcrumb of the prime competitor — one level per line.',
          'Open the prime competitor\'s listing and copy the breadcrumb above the title.',
          'The category decides the fee rate the profit projection uses.'] }
    ] },
    { title: '3 · Market Research', hint: 'the evidence someone else can re-check', fields: [
      { col: 'Terapeak overview', label: 'Terapeak Main Page Link',
        how: ['Seller Hub → Research → Terapeak product research → the main keyword · UK · last 30 days.',
          'Screenshot the overview with the totals visible — kommodo.ai link.'] },
      { col: 'Terapeak Second Page',
        how: ['Terapeak\'s second page for the same keyword — the sold-listings detail.',
          'Screenshot it the same way so the reviewer can check page 1 against page 2.'] },
      { col: 'Image Link of avg sold price', label: 'Image – Average Sold Price',
        how: ['Screenshot of the average sold price (Terapeak).',
          'The reviewer holds it against your proposed selling price.'] },
      { col: 'Total Competitors on main keyword', label: 'Total Competitors – Main Keyword',
        how: ['Search the main keyword on eBay UK and copy the results count — "9,500+ results for milk frother".',
          'Under 20,000 for a General item; under 100,000 for a Priority/CPC item.'] },
      { col: 'Sell Through',
        how: ['Terapeak: the sell-through rate for this keyword, last 30 days.',
          'Higher is better — it is sales against live listings.'] },
      { col: 'Sold Unit ANALYSIS', label: 'Sold Unit Analysis',
        how: ['From Terapeak sold listings: how many units the market moves in 30 days and how they spread.',
          'One line is enough — "top 10 sellers move ~600/mo, spread evenly".'] },
      { col: 'Price Range ANALYSIS', label: 'Price Range Analysis',
        how: ['The real sold-price spread — "£7.99 – £14.99, most at £10.99".',
          'Shows where our proposed price sits in the market.'] },
      { col: 'TOP THREE SALES', label: 'Top Three Sales – Competitors',
        how: ['Terapeak sorted by total sold: the 30-day counts of the top three sellers — "330 / 229 / 212".',
          'Over 200 combined passes the criteria; over 400 combined and the system suggests CPC below.'] }
    ] },
    { title: '4 · Competition Analysis', hint: 'who we are up against, floor to ceiling', fields: [
      { col: 'Ebay Link', label: 'Prime eBay Link',
        how: ['The best-selling UK competitor for this exact item — the listing we model ours on.',
          'For a DUPLICATED item: paste OUR existing live listing here instead.'] },
      { col: 'Prime Competitor Selling Price',
        how: ['That prime competitor\'s current price — "10.99".'] },
      { col: 'High Price Link', label: 'High Price Competitor Link',
        how: ['The dearest competitor still making sales — it proves the price ceiling.'] },
      { col: 'Competitor High Selling Price',
        how: ['That dear competitor\'s price — the ceiling the market actually pays.'] },
      { col: 'Competitors',
        how: ['How many serious sellers offer this exact item — count the first result pages, not the keyword total above.'] }
    ] },
    { title: '5 · Supplier Research', hint: 'where the item actually comes from', fields: [
      { col: 'Temu Link',
        how: ['Optional in every department — add it when Temu beats AliExpress on price or stock.'] },
      { col: 'Product Link 1 Main supplier', label: 'Product Link 1 – Main Supplier',
        how: ['The AliExpress listing we would actually order from — Choice / fast UK delivery preferred.',
          'Check the seller: rating 95%+, photo reviews, real stock.',
          'Also added in the supplier sheet.'] },
      { col: 'Product Link 2',
        how: ['A backup supplier for the same item — the order desk switches to it when link 1 dies or runs dry.', 'Auto-fill puts in a supplier with the same photo that is in stock and delivers to the UK; every find is listed under “Suppliers by picture”.'] },
      { col: 'Product Link 3',
        how: ['A second backup — three working links is the standard for a new item.', 'Auto-fill puts in a supplier with the same photo that is in stock and delivers to the UK; every find is listed under “Suppliers by picture”.'] },
      { col: 'Source Price',
        how: ['The real landed cost from the main supplier — a range is fine ("3.02 - 3.30"), the higher end is used.',
          'Include any shipping the supplier charges to us.'] }
    ] },
    { title: '6 · Pricing & Profitability', hint: 'Our Profit and ROI are computed by the portal from your two prices', fields: [
      { col: 'E-Bey Caluclator + £4', label: 'Proposed Selling Price',
        how: ['What we would sell at on eBay UK — price against the prime competitor, not the cheapest seller.',
          'Ranges like "8.99 - 11.99" are welcome for variation items.',
          'Block 8 below works the profit of every way to sell as you type.'] },
      { col: 'CPC Selling Chance', type: 'select', opts: HU_ADV_TYPES,
        how: ['Leave blank if unsure — Management sets the advertising type at approval.',
          'Block 8 shows the profit by CPC and by General side by side.'] }
    ] },
    { title: '7 · Listing Creation', hint: 'what the lister needs to publish it', fields: [
      { col: 'Image Link',
        how: ['A clean main-image link (supplier or competitor CDN) — the sheet builds its own preview from it.'] },
      { col: 'DESCRIPTION', label: 'Description', type: 'area', wide: true,
        how: ['Write it from the top competitors\' descriptions — bullet the selling points, sizes, what is in the box.',
          'No brand names, no medical or safety claims — that is what gets listings removed (see the violations study below).'] }
    ] },
    /* 25 Dec 2026 (owner: "one more box before submission, a comment box where the hunter feeds in their suggestions, and
       it becomes part of the submission"): the last box before Submit. It travels in the sheet's Comment column, and
       Management reads it first on the approval card. */
    /* 26 Dec 2026 (owner: "at the end of this page a box by the name Comment box, where the hunter can add comments,
       ideas, whatever they want to mention"): the same last box, under that name. The column stays "Comment". */
    { title: '9 · Comment box', hint: 'comments, ideas, anything you want to mention; it goes with the hunt', cls: 'hu-sugg', fields: [
      { col: 'Comment', label: 'Comment box', type: 'area', wide: true,
        ph: 'Your comments and ideas: which account suits it, a bundle or pack size, a better title or picture, the season to list it in, why you believe in it\u2026' }
    ] }
  ];

  var HU_REQUIRED = ['Title', 'Main Keyword Terapeak link', 'Product Link 1 Main supplier',
    'Source Price', 'E-Bey Caluclator + £4'];
  var HU_PRICE_COLS = ['Source Price', 'E-Bey Caluclator + £4'];

  /* 25 Sept (owner): three departments inside Product Hunting. The choice is written into the
     existing 'Seasonal' column — Consistent IS the New-item department (its historical name).
     New and Seasonal items must carry the FULL set (everything except the Temu link); only a
     Duplicated item — already live on one of our accounts, copied to another — travels light. */
  var HU_DEPTS = [
    { key: 'Consistent', label: 'New item', bullets: [
      'A brand-new product for us — not live on any of our accounts yet.',
      'Every field is compulsory except the Temu link.',
      'Full research: Terapeak both pages, competitor links and prices, three supplier links.'] },
    { key: 'Duplicated', label: 'Duplicated item', bullets: [
      'Already live on one of our accounts — being duplicated to another account.',
      'Allowed to travel light: the five core fields are enough (keyword, title, supplier link, both prices).',
      'Paste OUR existing listing as the Prime eBay Link so Management sees the original.'] },
    { key: 'Seasonal', label: 'Seasonal item', bullets: [
      'Holiday- or weather-driven — it sells in a window.',
      'All data compulsory except the Temu link — the same bar as a new item.',
      'Write the season window in your suggestions so approval and listing can time it.'] }
  ];
  var HU_DEPT = 'Consistent';
  var HU_OPTIONAL_ALWAYS = ['Temu Link', 'CPC Selling Chance', 'Comment'];
  function huRequiredCols() {
    if (HU_DEPT === 'Duplicated') { return HU_REQUIRED.slice(); }
    var away = huTpAway();
    return HU_FLAT.map(function (f) { return f.col; })
      .filter(function (c) { return HU_OPTIONAL_ALWAYS.indexOf(c) < 0 && !(away && HU_TP_ONLY.indexOf(c) >= 0); });
  }
  /* 1 Jan 2027 (owner: "put a mechanism in place so that my employees don't get this issue again and again"): the five boxes only
     Terapeak can fill. While it cannot be read (or has not come 5 minutes after the press) they hold nobody up: the hunt
     is submitted without them, and each says so in the sheet. */
  var HU_TP_ONLY = ['Terapeak overview', 'Terapeak Second Page', 'Image Link of avg sold price', 'Sell Through', 'Sold Unit ANALYSIS'];
  var HU_TP_NOTE = 'Not read yet (Terapeak on hold)';
  function huTpAway() {
    var L = (HU_LANES || {}).tp, a = HU_AF;
    if (a && a.tpShown) { return false; }
    return !!(L && (L.off || L.busy)) || !!(a && a.tpJob && a.tpJob.status === 'error') || !!(a && a.t0 && Date.now() - a.t0 > 300000);
  }
  function huMgmt() { return !!(STATE.user && (STATE.user.super || ['Management', 'Ops Head'].indexOf(STATE.user.role) >= 0)); }
  function huDeptDef() {
    for (var i = 0; i < HU_DEPTS.length; i++) { if (HU_DEPTS[i].key === HU_DEPT) { return HU_DEPTS[i]; } }
    return HU_DEPTS[0];
  }

  /* "if top three sellers have more than 400 sales in last 30 days the system will give a
     suggestion to add this item to cpc — the system's suggestion and our selection." Derived
     live from the TOP THREE SALES box, and again on the approval card — never stored. */
  function huTop3Sum(v) {
    var m = String(v == null ? '' : v).replace(/[£$,]/g, '').match(/\d+(?:\.\d+)?/g);
    if (!m || !m.length) { return null; }
    return m.slice(0, 3).map(Number).reduce(function (a, b) { return a + b; }, 0);
  }
  function huCpcSuggestHtml(v) {
    var sum = huTop3Sum(v);
    if (sum === null || sum <= 400) { return ''; }
    return '<div class="hu-box hu-sug"><div class="k">⚡ System suggestion — add to CPC</div>' +
      '<div class="hu-txt">The top three sellers sold <b class="num">' + esc(String(Math.round(sum))) +
      '</b> units in the last 30 days (over 400). Management makes the final selection at approval.</div></div>';
  }

  /* Evidence columns on a review card, in reading order. 'Main Keyword Terapeak link' is plain
     text in practice, so every one of these goes through the same link-or-text renderer. */
  var HU_EVIDENCE = ['Main Keyword Terapeak link', 'Image Link of avg sold price',
    'Terapeak overview', 'Terapeak Second Page', 'Temu Link',
    'Product Link 1 Main supplier', 'Product Link 2', 'Product Link 3', 'Ebay Link',
    'High Price Link', 'Image Link'];
  /* 5 Dec (owner): Sell Through, Competitors, TOP THREE SALES, Total Competitors, Price Range /
     Sold Unit analysis and Competitor High Selling Price are filled in the hunters' back sheet,
     never fed to the portal — they were seven empty dashes on every approval card, so the card
     no longer shows them (the hunting form still asks for them; the CPC suggestion still reads
     TOP THREE SALES when it does arrive). */
  var HU_NUMBERS = ['Source Price', 'E-Bey Caluclator + £4', 'Prime Competitor Selling Price'];

  var HU_FLAT = [];
  (function () {
    var n = 0, s, f;
    for (s = 0; s < HU_SECTIONS.length; s++) {
      for (f = 0; f < HU_SECTIONS[s].fields.length; f++) {
        HU_SECTIONS[s].fields[f].id = 'huF' + (n++);
        HU_FLAT.push(HU_SECTIONS[s].fields[f]);
      }
    }
  })();

  VIEW_CSS.push(
    '#huQBody .hu-item,#huRvBody .hu-item{content-visibility:auto;contain-intrinsic-size:auto 900px}' +
    /* 25 Dec 2026 (owner: "wrap them up; open by a click if I want to see"): the page's closed boxes */
    '.hu-fold{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel-2);margin:0 0 12px}' +
    '.hu-fold>summary{cursor:pointer;list-style:none;padding:11px 15px;font-size:13px;font-weight:800;color:var(--text);display:flex;gap:10px;align-items:center;flex-wrap:wrap}' +
    '.hu-fold>summary::-webkit-details-marker{display:none}.hu-fold>summary::before{content:"\\25B8";color:var(--gold-a);font-size:12px}.hu-fold[open]>summary::before{content:"\\25BE"}' +
    '.hu-fold>summary .s{font-weight:600;font-size:12px;color:var(--text-3)}.hu-fold>.bd{padding:2px 15px 15px}' +
    '.hu-sec.hu-sugg{border:1px solid var(--gold-a);border-radius:12px;padding:12px 15px;background:rgba(233,169,60,.06);margin-top:12px}.hu-sugg .hu-ta{min-height:92px}' +
    '.pv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:10px;margin:10px 0}' +
    '.pv-c{border:1px solid var(--gold-line);border-left:4px solid var(--text-3);border-radius:10px;padding:10px 12px;background:var(--panel);font-size:12px;line-height:1.5}' +
    '.pv-c.high{border-left-color:var(--bad)}.pv-c.care{border-left-color:var(--warn)}.pv-c b.h{font-size:13px}.pv-c .safe{margin-top:5px;font-weight:700}' +
    '.pv-tag{display:inline-block;padding:2px 8px;border-radius:6px;font-size:10px;font-weight:900;letter-spacing:.04em;text-transform:uppercase;background:rgba(120,132,152,.14);color:var(--text-2);white-space:nowrap}' +
    '.pv-tag.high{background:rgba(239,68,68,.16);color:var(--bad)}.pv-tag.care{background:rgba(255,159,67,.16);color:var(--warn)}' +
    /* 25 Dec 2026: the band of a hunt finalised on the Hunting page (running / saved / stopped, and why) */
    '.hu-auto{border:1px solid var(--gold-a);border-radius:12px;padding:10px 14px;margin:10px 0;font-size:12.5px;font-weight:700;line-height:1.55;background:rgba(233,169,60,.08);color:var(--text)}' +
    '.hu-auto.ok{border-color:var(--ok);background:rgba(16,185,129,.08)}.hu-auto.stop{border-color:var(--warn);background:rgba(255,159,67,.08)}.hu-auto .minibtn{margin-left:8px}.hu-auto ul{margin:4px 0 0;padding-left:18px;font-weight:600}' +
    /* 19 Dec 2026: source chips under auto-filled boxes + the Terapeak graphs panel */
    '.hu-src{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:5px}' +
    '.hu-src-k{font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3,#8a93a6);margin-right:2px}' +
    '.hu-chip{display:inline-block;padding:2px 8px;border-radius:6px;background:rgba(56,132,255,.14);border:1px solid rgba(56,132,255,.45);color:#7fb2ff;font-size:11px;font-weight:700;line-height:16px;text-decoration:none;white-space:nowrap;max-width:220px;overflow:hidden;text-overflow:ellipsis}' +
    '.hu-chip:hover{background:rgba(56,132,255,.28);color:#fff}' +
    '.hu-tp{margin-top:12px;border:1px solid var(--gold-line);border-radius:12px;padding:10px;background:var(--panel-2)}' +
    '.hu-tp-t{font-weight:800;font-size:12px;margin-bottom:8px}' +
    '.hu-sup{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px}.hu-sup-c{border:1px solid rgba(120,132,152,.25);border-radius:10px;padding:7px;font-size:11px;line-height:1.45;min-width:0;display:flex;flex-direction:column;gap:3px}' +
    '.hu-sup-c.on{border-color:var(--ok)}.hu-sup-c img{width:100%;height:120px;object-fit:contain;background:#fff;border-radius:7px;display:block}.hu-sup-c .n{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--text-2)}.hu-sup-c .p{font-weight:800;font-size:13px}.hu-sup-c .y{color:var(--warn);font-weight:700}' +
    '.hu-sup-c .b{display:flex;flex-wrap:wrap;gap:4px;margin-top:auto;padding-top:3px}.hu-sup-c .b .minibtn{padding:3px 7px;font-size:11px}.hu-sup-h{font-weight:800;font-size:12px;margin:10px 0 6px}#huAfSup details{margin-top:8px;font-size:12px}#huAfSup summary{cursor:pointer;color:var(--text-2)}' +
    '.hu-tp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px}' +
    '.hu-tp-card{border:1px solid rgba(120,132,152,.25);border-radius:10px;padding:8px}' +
    '.hu-tp-h{display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:12px;margin-bottom:6px}' +
    '.hu-tp-img{width:100%;max-height:220px;object-fit:contain;border-radius:6px;background:#fff;display:block}' +
    '.hu-tp-n{display:flex;flex-wrap:wrap;gap:10px;font-size:11px;margin-top:6px;color:var(--text-2)}' +
    '.hu-tp-n b{color:var(--text);font-size:12px}' +
    '.hu-tp-none{font-size:11px;opacity:.7;padding:20px 0;text-align:center}' +
    /* 20 Dec: the stage tracker — done / running / queued, each with its time, and the boxes filling */
    '.hu-track{margin-top:10px;border:1px solid var(--gold-line);border-radius:12px;padding:10px 12px;background:var(--panel-2)}' +
    '.hu-track-h{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12px;font-weight:800;margin-bottom:6px}' +
    '.hu-track-h .hu-track-eta{font-weight:600;color:var(--text-2)}' +
    '.hu-bar{height:8px;border-radius:6px;background:rgba(120,132,152,.2);overflow:hidden;margin-bottom:8px}' +
    '.hu-bar>i{display:block;height:100%;background:linear-gradient(90deg,#3884ff,#7fb2ff);border-radius:6px;transition:width .5s}' +
    '.hu-track-r{display:grid;grid-template-columns:18px 1fr auto;gap:8px;align-items:center;font-size:12px;padding:4px 0;border-top:1px dashed rgba(120,132,152,.18)}' +
    '.hu-track-r:first-of-type{border-top:0}' +
    '.hu-track-r .st{width:14px;height:14px;border-radius:50%;display:inline-block;border:2px solid rgba(120,132,152,.5)}' +
    '.hu-track-r.done .st{background:#2fbf71;border-color:#2fbf71;position:relative}' +
    '.hu-track-r.done .st:after{content:"";position:absolute;left:3px;top:0px;width:4px;height:8px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}' +
    '.hu-track-r.run .st{border-color:#3884ff;border-top-color:transparent;animation:huspin .9s linear infinite}' +
    '@keyframes huspin{to{transform:rotate(360deg)}}' +
    '.hu-track-r .t{color:var(--text-2);white-space:nowrap;font-variant-numeric:tabular-nums}' +
    '.hu-track-r.done .t{color:#2fbf71}.hu-track-r.run .t{color:#7fb2ff}.hu-track-r.fail .t,.hu-track-r.fail .d{color:#e86a6a}.hu-track-r.fail .st{border-color:#e86a6a}' +
    '.hu-track-r .d{font-size:11px;color:var(--text-3,#8a93a6)}' +
    '.hu-lanes{margin:0 0 10px}.hu-lane{border:1px solid #e86a6a;border-left-width:4px;border-radius:10px;padding:8px 12px;margin-top:6px;font-size:12.5px;line-height:1.45;color:var(--text)}.hu-lane b{color:#e86a6a}.hu-lane.soft{border-color:rgba(125,160,200,.45)}.hu-lane.soft b{color:var(--text)}.hu-lane .minibtn{margin:8px 8px 0 0}' +
    '.hu-tp-read{display:grid;gap:3px;font-size:12px;margin-bottom:8px;padding:8px 10px;border-radius:8px;background:rgba(56,132,255,.07)}' +
    '.hu-tp-read b{display:inline-block;min-width:120px;color:var(--text)}' +
    '.hb{--hb-s1:#338ced;--hb-s2:#e76624;--hb-mute:#7a8597;--hb-grid:rgba(150,162,184,.2);display:grid;gap:12px}' +
    '[data-theme="ivory"] .hb{--hb-s1:#257de0;--hb-s2:#f47230;--hb-mute:#9aa1ad;--hb-grid:#e2e2e2}' +
    '.hb-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;font-size:13px;font-weight:800}.hb-h span{font-weight:600;color:var(--text-3);font-size:11.5px}' +
    '.hb-sec{border:1px solid var(--gold-line);border-radius:12px;padding:12px 14px;background:var(--panel);min-width:0}' +
    '.hb-sec>h4{margin:0 0 8px;font-size:11.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-a);display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}' +
    '.hb-sec>h4 span{letter-spacing:0;text-transform:none;font-weight:600;color:var(--text-3);font-size:11.5px}.hb-sec>h4 .hu-chip{letter-spacing:0;text-transform:none}' +
    '.hb-v{border-radius:12px;padding:12px 14px;border:1px solid var(--gold-line);background:var(--panel);display:grid;gap:10px}.hb-v-r{display:flex;gap:12px;align-items:flex-start}' +
    '.hb-v-r.yes .hb-v-b{background:var(--ok-soft)}.hb-v-r.care .hb-v-b{background:var(--warn-soft)}.hb-v-r.no .hb-v-b{background:var(--bad-soft)}' +
    '.hb-v-b{flex:none;font-weight:900;font-size:13px;letter-spacing:.06em;padding:7px 11px;border-radius:8px;color:var(--text);border:1.5px solid var(--text-3);white-space:nowrap;min-width:128px;text-align:center}' +
    '.hb-v-b i{font-style:normal;margin-right:6px;color:var(--text-3)}.hb-v-r.yes .hb-v-b{border-color:var(--ok)}.hb-v-r.yes .hb-v-b i{color:var(--ok)}.hb-v-r.care .hb-v-b{border-color:var(--warn)}.hb-v-r.care .hb-v-b i{color:var(--warn)}.hb-v-r.no .hb-v-b{border-color:var(--bad)}.hb-v-r.no .hb-v-b i{color:var(--bad)}' +
    '.hb-v-q{font-size:11.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-a)}.hb-v-l{font-size:14px;font-weight:800;color:var(--text);margin-top:2px;line-height:1.4}' +
    '.hb-why{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:5px 16px;margin-top:8px;font-size:12px;line-height:1.45;color:var(--text-2)}.hb-why b,.hb-find b{color:var(--text)}' +
    '.hb-t{font-style:normal;font-size:9.5px;margin-right:6px;color:var(--text-3)}.hb-t.up{color:var(--ok)}.hb-t.down{color:var(--bad)}' +
    '.hb-boxes{display:flex;flex-wrap:wrap;gap:6px}.hb-box{border:1px solid var(--gold-line);background:var(--panel-2);color:var(--text-2);border-radius:8px;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit}' +
    '.hb-box:hover{border-color:var(--gold-line-hi)}.hb-box.on{border-color:var(--gold-a);color:var(--text);background:rgba(233,180,60,.16)}' +
    '.hb-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(124px,1fr));gap:8px;margin:8px 0}.hb-tile{border:1px solid var(--hb-grid);border-radius:10px;padding:7px 10px;min-width:0}' +
    '.hb-tile .k{display:block;font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--text-3)}.hb-tile b{font-size:16px;font-weight:800;color:var(--text)}.hb-tile .s{display:block;font-size:11px;color:var(--text-3);font-weight:600;line-height:1.35}' +
    '.hb-plot{position:relative;margin-top:6px}.hb-plot svg{display:block;width:100%;height:auto;outline:none;touch-action:pan-y}.hb-plot svg:focus-visible{outline:1px solid var(--gold-line-hi);border-radius:6px}' +
    '.hb-g{stroke:var(--hb-grid);stroke-width:1}.hb-ax{fill:var(--text-3);font-size:10.5px;font-weight:600}.hb-pt{fill:var(--text-2);font-size:11px;font-weight:800}.hb-cross{stroke:var(--text-2);stroke-width:1}' +
    '.hb-leg{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:11.5px;color:var(--text-2);font-weight:600;margin:2px 0 4px}.hb-leg span{display:inline-flex;align-items:center;gap:6px}' +
    '.hb-k{display:inline-block;width:16px;height:0;border-top:2px solid var(--hb-s1);flex:none}.hb-k.s2{border-top-color:var(--hb-s2)}.hb-k.mute{border-top-color:var(--hb-mute)}.hb-k.dash{border-top-style:dashed}.hb-k.bar{height:9px;width:10px;border-top:0;background:var(--hb-s1);border-radius:2px}.hb-k.range{height:9px;width:14px;border-top:0;background:var(--hb-s1);opacity:.35;border-radius:2px}' +
    '.hb-tip{position:absolute;z-index:5;pointer-events:none;background:var(--bg1);border:1px solid var(--gold-line-hi);border-radius:8px;padding:6px 10px;font-size:11.5px;min-width:130px;box-shadow:0 6px 18px rgba(0,0,0,.35)}' +
    '.hb-tip-h{font-weight:700;color:var(--text-2);margin-bottom:3px}.hb-tip-r{display:flex;align-items:center;gap:7px;white-space:nowrap;color:var(--text-3)}.hb-tip-r b{color:var(--text)}' +
    '.hb-tbl{margin-top:4px;font-size:11.5px}.hb-tbl summary,.hb-how summary{cursor:pointer;color:var(--text-3);font-weight:700;font-size:11.5px}.hb-tbl .scroll{max-height:240px;overflow:auto;margin-top:6px}' +
    '.hb-tbl table{border-collapse:collapse;width:100%}.hb-tbl th,.hb-tbl td{padding:3px 8px;border-bottom:1px solid var(--hb-grid);text-align:right;white-space:nowrap;color:var(--text-2)}.hb-tbl th:first-child,.hb-tbl td:first-child{text-align:left}.hb-tbl th{position:sticky;top:0;background:var(--bg1)}' +
    '.hb-find{display:grid;gap:5px;font-size:12.5px;line-height:1.45;margin-top:8px;color:var(--text-2)}.hb-find-h{font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-3)}' +
    '.hb-gh{margin-top:10px}.hb-di{display:flex;flex-wrap:wrap;align-items:baseline;gap:3px 8px;margin:0 0 8px;font-size:12.5px;line-height:1.45;color:var(--text-2)}.hb-di>b{font-size:14px;color:var(--text)}' +
    '.hb-say{display:flex;flex-wrap:wrap;gap:12px 32px;margin-top:12px;padding:13px 15px;border:1px solid var(--line,var(--gold-line));border-radius:12px;background:var(--panel-2)}.hb-say>div{flex:1 1 300px;min-width:0}.hb-say-r{display:grid;grid-template-columns:16px 104px minmax(0,1fr);gap:6px;align-items:baseline;padding:4px 0;font-size:13px;line-height:1.4}.hb-say-r span{color:var(--text-3);font-size:12px}.hb-say-r b{color:var(--text);font-weight:700}.hb-say>.hb-say-do{flex:1 1 100%}.hb-say-do{border-top:1px solid var(--line,var(--gold-line));padding-top:10px;display:flex;gap:12px;align-items:baseline;flex-wrap:wrap}.hb-say-do span{color:var(--text-3);font-size:12px}.hb-say-do b{font-size:14.5px;color:var(--text)}' +
    '.hb-prin{margin-top:10px;border-left:3px solid var(--gold-a);padding:8px 12px;background:rgba(233,180,60,.08);border-radius:0 8px 8px 0;font-size:12.5px;line-height:1.5;color:var(--text)}' +
    '.hb-prin>b{display:block;font-size:10.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--gold-a);margin-bottom:2px}.hb-prin-p{margin-top:4px;font-weight:700}' +
    '.hb-how{font-size:11.5px;color:var(--text-2);margin-top:8px}.hb-how ul{margin:6px 0 0 16px;padding:0;display:grid;gap:3px;line-height:1.45}.hb-how img{max-width:100%;border-radius:8px;background:#fff;margin-top:6px;display:block}' +
    '.hb-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}.hb-two>div{min-width:0}.hb-fig{display:block;width:100%;max-width:460px;height:auto;margin-top:4px}' +
    '.hb-hbar{display:grid;grid-template-columns:minmax(120px,38%) 1fr 44px;gap:8px;align-items:center;font-size:12px}.hb-hbar i{display:block;height:10px}.hb-hbar u{display:block;height:10px;background:var(--hb-s1);border-radius:0 4px 4px 0}.hb-hbar b{text-align:right}' +
    '.hb-ext{margin-top:10px;font-size:12.5px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}.hb-ext>b{color:var(--text)}.hb-ext>span{color:var(--text-2);font-weight:700}.hb-ext .hb-how{flex-basis:100%;margin-top:2px}' +
    '.hb-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px;margin-top:6px}.hb-kpi div{border:1px solid var(--hb-grid);border-radius:8px;padding:5px 8px}.hb-kpi span{display:block;font-size:10px;font-weight:800;letter-spacing:.06em;color:var(--text-3)}.hb-kpi b{color:var(--text);font-size:13px}.hb-kpi em{display:block;font-style:normal;font-size:11px;color:var(--text-3)}' +
    '.hb-shot{margin-top:10px}.hb-shot>a img{display:block;max-width:100%;border-radius:10px;background:#fff;border:1px solid var(--hb-grid)}' +
    '.hb-ways{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:10px}.hb-ways th{font-size:10.5px;letter-spacing:.05em;color:var(--text-3);text-align:left;padding:4px 8px;font-weight:800;vertical-align:bottom;white-space:nowrap}' +
    '.hb-ways td{padding:8px;border-top:1px solid var(--hb-grid);vertical-align:top;color:var(--text-2);white-space:nowrap}.hb-ways td.on,.hb-ways th.on{background:rgba(233,180,60,.07)}.hb-ways td.best{box-shadow:inset 0 0 0 1.5px var(--gold-a);border-radius:8px}' +
    '.hb-ways td>b{color:var(--text)}.hb-pf{font-size:15px}.hb-sub{font-size:11px;color:var(--text-3);font-weight:600;margin-top:2px}' +
    '.hb-ok{display:inline-block;font-size:10.5px;font-weight:800;border-radius:6px;padding:1px 6px;border:1px solid var(--hb-grid);color:var(--text-2);white-space:nowrap;vertical-align:1px}.hb-ok i,.hb-flag i{font-style:normal;margin-right:4px}.hb-ok.pays i{color:var(--ok)}.hb-ok.idea i{color:var(--warn)}.hb-ok.low i,.hb-flag i{color:var(--bad)}' +
    '.hb-flag{font-size:10.5px;font-weight:700;color:var(--text-2);margin-top:3px;letter-spacing:0}' +
    '.hu-imgwrap{display:inline-block;border:1px solid var(--gold-line);border-radius:10px;overflow:hidden;background:var(--panel-2);line-height:0}' +
    '.hu-imgwrap:hover{border-color:var(--gold-line-hi)}' +
    '.hu-img{max-width:220px;max-height:150px;object-fit:contain;display:block}' +
    '.scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}' +
    '.minibtn{padding:6px 12px;border:1px solid rgba(120,132,152,.35);border-radius:8px;font-weight:800;font-size:12px;color:var(--text-2);transition:all .15s}' +
    '.minibtn:hover{border-color:var(--blue);color:var(--blue-2);box-shadow:var(--glow-blue)}' +
    '.minibtn[disabled]{opacity:.4;cursor:default;box-shadow:none}' +
    '.hu-dept{display:grid;gap:10px;grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:14px}' +
    '.hu-dcard{text-align:left;padding:12px 14px;border-radius:12px;border:1px solid var(--gold-line);background:var(--panel);color:var(--text);font:inherit;cursor:pointer;transition:border-color .15s,box-shadow .15s}' +
    '.hu-dcard:hover{border-color:var(--gold-line-hi)}' +
    '.hu-dcard.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset;background:rgba(212,175,55,.06)}' +
    '.hu-dcard b{display:block;font-size:13.5px;font-weight:800;color:var(--gold-a)}' +
    '.hu-dcard ul{margin:7px 0 0;padding-left:16px}' +
    '.hu-dcard li{font-size:11px;color:var(--text-2);font-weight:600;line-height:1.5;margin-top:3px}' +
    '.hu-how{margin:5px 0 0;padding-left:16px}' +
    '.hu-how li{font-size:11px;color:var(--text-3);font-weight:600;line-height:1.5;margin-top:2px}' +
    '.hu-box.hu-sug{background:linear-gradient(135deg,rgba(233,169,60,.14),rgba(233,169,60,.04));border-color:var(--gold-line-hi)}' +
    '.hu-box.hu-sug .k{color:var(--gold-a)}' +
    '.hu-sec{padding:16px 0}.hu-sec+.hu-sec{border-top:1px solid var(--gold-line)}' +
    '.hu-sec:first-child{padding-top:2px}' +
    '.hu-sec-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:10px}' +
    '.hu-sec-h b{font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.11em;color:var(--gold-a)}' +
    '.hu-sec-h span{font-size:11.5px;color:var(--text-3);font-weight:600}' +
    '.hu-grid{display:grid;gap:13px;grid-template-columns:repeat(2,minmax(0,1fr))}' +
    '.hu-grid .hu-wide{grid-column:1/-1}' +
    '.hu-grid .field{margin-top:0;min-width:0}' +
    '.hu-in,.hu-ta,.hu-sel{width:100%;padding:11px 13px;border-radius:10px;border:1px solid var(--gold-line-hi);background:var(--panel);color:var(--text);font:inherit;font-weight:600}' +
    '.hu-ta{resize:vertical;min-height:64px}' +
    '.hu-in:focus,.hu-ta:focus,.hu-sel:focus{outline:none;border-color:var(--blue);box-shadow:var(--glow-blue)}' +
    '.hu-hint{font-size:11px;color:var(--text-3);font-weight:600;margin-top:5px;line-height:1.45}' +
    '.hu-req{color:var(--gold-a);font-weight:800}' +
    '.hu-btns{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:16px}' +
    '.hu-tiles{display:grid;gap:11px;grid-template-columns:repeat(4,minmax(0,1fr));margin-top:13px}' +
    '.hu-tile{padding:12px 14px;border-radius:10px;border:1px solid var(--gold-line-hi);background:var(--panel);min-width:0}' +
    '.hu-tile .k{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.09em;color:var(--text-3);font-weight:800}' +
    '.hu-tile b{display:block;font-size:19px;font-weight:800;margin-top:5px;word-break:break-word}' +
    '.hu-tile.big b{font-size:23px}' +
    '.hu-calc-note{font-size:11.5px;color:var(--text-2);font-weight:600;line-height:1.5;margin-top:12px}' +
    '.hu-flag{background:var(--warn-soft);border:1px solid rgba(255,159,67,.35);border-radius:10px;padding:9px 12px;margin-top:8px;font-size:12.5px;font-weight:600;line-height:1.5}' +
    '.hu-flag b{color:var(--warn);display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.09em;margin-bottom:3px}' +
    '.hu-item{padding:16px 0}.hu-item+.hu-item{border-top:1px solid var(--gold-line)}' +
    '.hu-item:first-child{padding-top:2px}' +
    '.hu-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}' +
    '.hu-t{font-weight:800;flex:1 1 220px;min-width:0;word-break:break-word}' +
    '.hu-meta{font-size:11.5px;color:var(--text-3);font-weight:700;letter-spacing:.03em}' +
    '.hu-box{margin-top:10px;padding:11px 13px;border-radius:10px;background:rgba(120,132,152,.10);border:1px solid var(--gold-line)}' +
    '.hu-box .k{font-size:10.5px;text-transform:uppercase;letter-spacing:.09em;font-weight:800;color:var(--text-3);margin-bottom:5px}' +
    '.hu-box.hu-say{background:var(--blue-soft);border-color:rgba(61,155,240,.30)}' +
    '.hu-box.hu-say .k{color:var(--blue-2)}' +
    '.hu-box.hu-bad{background:var(--bad-soft);border-color:rgba(240,96,90,.45)}' +
    '.hu-box.hu-bad .k{color:var(--bad)}' +
    '.hu-box.hu-warn{background:var(--warn-soft);border-color:rgba(255,159,67,.4)}' +
    '.hu-box.hu-warn .k{color:var(--warn)}' +
    '.hu-txt{white-space:pre-wrap;word-break:break-word;font-size:12.5px;line-height:1.55}' +
    '.hu-link{color:var(--blue-2);font-weight:700;word-break:break-all}' +
    '.hu-lg{display:grid;gap:10px 16px;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:6px}' +
    '.hu-lr{font-size:12.5px;font-weight:600;min-width:0}' +
    '.hu-lr .k{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.09em;color:var(--text-3);font-weight:800;margin-bottom:3px}' +
    '.hu-none{color:var(--text-3);font-weight:600}' +
    '.pill.hu-ok{background:linear-gradient(135deg,rgba(233,169,60,.20),rgba(233,169,60,.05));color:var(--gold-a);border:1px solid var(--gold-line-hi)}' +
    '.pill.hu-no{background:var(--bad-soft);color:var(--bad)}' +
    '.pill.hu-wait{background:var(--warn-soft);color:var(--warn)}' +
    '.pill.hu-rev{background:var(--warn-soft);color:var(--warn);border:1px solid rgba(255,159,67,.45)}' +
    '.hu-chips{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0 2px}' +
    '.hu-chipk{font-size:10.5px;text-transform:uppercase;letter-spacing:.09em;color:var(--text-3);font-weight:700;margin-top:10px}' +
    '.hu-chip{border:1px solid var(--gold-line);background:var(--panel-2);color:var(--text-2);border-radius:999px;' +
      'padding:4px 10px;font-size:11.5px;font-weight:600;cursor:pointer;user-select:none;transition:border-color .15s,color .15s;line-height:1.3}' +
    /* folded reason groups: two buttons, the chips unfold under the pressed one */
    '.hu-rsn{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:2px}' +
    '.hu-rsnb{border:1px solid var(--gold-line);border-radius:9px;background:var(--panel);color:var(--text-2);font:inherit;font-weight:800;font-size:11.5px;padding:6px 11px;cursor:pointer;transition:border-color .15s,color .15s}' +
    '.hu-rsnb:hover{border-color:var(--gold-line-hi)}' +
    '.hu-rsnb.on{border-color:var(--gold-a);color:var(--gold-a);background:rgba(212,175,55,.07)}' +
    '.hu-rsnb.bad.on{border-color:var(--bad);color:var(--bad);background:var(--bad-soft)}' +
    '.hu-rsnb.rev.on{border-color:var(--warn);color:var(--warn);background:var(--warn-soft)}' +
    '.hu-rsnb i{font-style:normal;opacity:.7;margin-left:6px;font-size:10.5px}' +
    '.hu-rsnb .n{display:inline-block;min-width:16px;padding:0 5px;margin-left:6px;border-radius:999px;background:var(--gold-a);color:#1a1a1a;font-size:10px;line-height:16px;text-align:center}' +
    '.hu-rsng{display:none;padding:8px 10px 6px;border:1px dashed var(--gold-line);border-radius:10px;margin-top:8px}' +
    '.hu-rsng.open{display:block}' +
    '.hu-rsng .hu-chipk{margin-top:0}' +
    '.hu-chip:hover{border-color:var(--gold-line-hi)}' +
    '.hu-chip.on{border-color:var(--gold-a);color:var(--gold-a);background:rgba(212,175,55,.08)}' +
    '.hu-revbtn{border-color:rgba(255,159,67,.55)!important;color:var(--warn)!important}' +
    '.hu-revband{background:var(--warn-soft);border:1px solid rgba(255,159,67,.4);border-radius:12px;' +
      'padding:10px 14px;margin-bottom:14px;font-size:13px;font-weight:600;display:flex;align-items:center;gap:10px;flex-wrap:wrap}' +
    '.pill.hu-view{background:rgba(120,132,152,.16);color:var(--text-2)}' +
    '.hu-dec{margin-top:14px;padding-top:14px;border-top:1px solid var(--gold-line)}' +
    '.hu-empty{color:var(--text-2);font-weight:700;padding:10px 0}' +
    '.hu-empty span{display:block;color:var(--text-3);font-weight:600;font-size:12.5px;margin-top:4px}' +
    /* 5 Dec (owner): the pulse is one card — every box is a button that opens the rows behind it */
    '.hu-krow{font-size:10.5px;text-transform:uppercase;letter-spacing:.11em;color:var(--gold-a);font-weight:800;margin:14px 0 8px;display:flex;align-items:baseline;gap:10px}' +
    '.hu-krow:first-child{margin-top:0}' +
    '.hu-krow span{text-transform:none;letter-spacing:0;color:var(--text-3);font-weight:600;font-size:11.5px}' +
    '.hu-kpis{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}' +
    '.hu-kpi{position:relative;text-align:left;padding:12px 14px 11px;border-radius:12px;border:1px solid var(--gold-line-hi);background:var(--panel);' +
      'color:var(--text);font:inherit;cursor:pointer;min-width:0;transition:border-color .15s,box-shadow .15s,transform .15s}' +
    '.hu-kpi:hover{border-color:var(--gold-a);transform:translateY(-1px);box-shadow:0 6px 18px rgba(0,0,0,.25)}' +
    '.hu-kpi.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset;background:rgba(212,175,55,.07)}' +
    '.hu-kpi .k{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.09em;color:var(--text-3);font-weight:800}' +
    '.hu-kpi .num{display:block;font-size:24px;font-weight:800;margin-top:6px;line-height:1.1;font-variant-numeric:tabular-nums}' +
    '.hu-kpi .sub{display:block;font-size:10.5px;color:var(--text-3);font-weight:600;margin-top:5px;line-height:1.35;min-height:14px}' +
    '.hu-kpi .arrow{position:absolute;right:11px;top:11px;font-size:11px;color:var(--text-3);opacity:0;transition:opacity .15s}' +
    '.hu-kpi:hover .arrow,.hu-kpi.on .arrow{opacity:1}' +
    '.hu-kpi.on .arrow{color:var(--gold-a)}' +
    '.hu-drill{margin-top:12px;border:1px solid var(--gold-line-hi);border-radius:12px;background:var(--panel-2);padding:12px 14px;animation:huDrillIn .18s ease-out}' +
    '@keyframes huDrillIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}' +
    '.hu-drill-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:8px}' +
    '.hu-drill-h b{font-size:13px;font-weight:800;color:var(--gold-a)}' +
    '.hu-drill-h span{font-size:11.5px;color:var(--text-3);font-weight:600}' +
    '.hu-drill-h .x{margin-left:auto;border:1px solid var(--gold-line);border-radius:8px;background:var(--panel);color:var(--text-2);font:inherit;font-weight:800;font-size:11.5px;padding:4px 10px;cursor:pointer}' +
    '.hu-drill-h .x:hover{border-color:var(--gold-a);color:var(--gold-a)}' +
    '.hu-drill .ir-tbl td{vertical-align:top}' +
    '.hu-drow[data-hu-jump]{cursor:pointer}.hu-drow[data-hu-jump]:hover td{background:rgba(212,175,55,.05)}' +
    '.hu-dsub{font-size:10.5px;color:var(--text-3);font-weight:600;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:420px}' +
    '.hu-hrow{cursor:pointer}.hu-hrow:hover td{background:rgba(212,175,55,.05)}' +
    '.hu-hrow.on td{background:rgba(212,175,55,.09)}' +
    '.hu-hrow td:first-child b{display:block}' +
    '.hu-hrow td:first-child small{display:block;font-size:10px;color:var(--text-3);font-weight:600;margin-top:1px}' +
    '.hu-item.hu-lit{outline:2px solid var(--gold-a);outline-offset:8px;border-radius:8px;transition:outline-color 1.2s}' +
    '.hu-item.hu-lit.hu-fade{outline-color:transparent}' +
    '@media (max-width:880px){' +
      '.hu-grid,.hu-lg{grid-template-columns:1fr}' +
      '.hu-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}' +
      '.hu-tile b{font-size:17px}.hu-tile.big b{font-size:20px}' +
      '.hu-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.hu-kpi .num{font-size:20px}' +
    '}'
  );

  // ---------- safety + small helpers (RL-3) ----------
  /** esc() leaves quotes intact, so attribute values need the stricter form. */
  function huAttr(v) { return esc(v).replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function huStr(v) { return String(v == null ? '' : v).replace(/^\s+|\s+$/g, ''); }
  function huHas(arr, v) { return arr.indexOf(v) >= 0; }
  function huRole() { return (STATE.user && STATE.user.role) || ''; }
  function huEl(id) { return $(id); }
  function huPick(root, attr, val) {
    var els = root.querySelectorAll('[' + attr + ']'), i;
    for (i = 0; i < els.length; i++) { if (els[i].getAttribute(attr) === val) return els[i]; }
    return null;
  }
  function huCount(key, n) {
    if (!STATE.counts) { STATE.counts = {}; }
    STATE.counts[key] = n;
    if (typeof refreshBadges === 'function') { refreshBadges(); }
  }

  /** Mirrors the server's huntFirstNumber_ so the form asks for the same thing the server does. */
  function huFirstNumber(v) {
    var m = String(v == null ? '' : v).replace(/[£$,]/g, '').match(/\d+(?:\.\d+)?/);
    return m ? Number(m[0]) : null;
  }
  function huMoney(n) { return '£' + (Math.round(Number(n) * 100) / 100).toFixed(2); }

  /** A sheet cell is money only when it is a real number; 'x - y' ranges and '£53.08 - 47.54'
      strings stay exactly as typed rather than being flattened into a false figure. */
  function huCellMoney(v) {
    if (v === '' || v === null || v === undefined) return '<span class="hu-none">—</span>';
    if (typeof v === 'number' && isFinite(v)) return '<span class="num">' + esc(huMoney(v)) + '</span>';
    return '<span class="hu-txt">' + esc(huStr(v)) + '</span>';
  }
  /** The ROI column is number-formatted '0%', so a stored 0.39 means 39%. calcProjectedProfit
      returns roiPct on the other scale (39.2 means 39%) — the two never share a formatter. */
  function huCellRoi(v) {
    if (v === '' || v === null || v === undefined) return '<span class="hu-none">—</span>';
    if (typeof v === 'number' && isFinite(v)) return '<span class="num">' + esc(Math.round(v * 100) + '%') + '</span>';
    return '<span class="hu-txt">' + esc(huStr(v)) + '</span>';
  }
  function huCell(v) {
    var s = huStr(v);
    return s ? '<span class="hu-txt">' + esc(s) + '</span>' : '<span class="hu-none">—</span>';
  }
  /** RL-3: a cell becomes an anchor only when safeUrl() accepts it; anything else is inert text. */
  /** Today 23:59 in Pakistan time, in datetime-local format — the default listing deadline. */
  function huTodayEndPkt() {
    var pk = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' }));
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    return pk.getFullYear() + '-' + p2(pk.getMonth() + 1) + '-' + p2(pk.getDate()) + 'T23:59';
  }

  function huLinkOrText(v) {
    var s = huStr(v), u = safeUrl(s);
    if (!s) return '<span class="hu-none">—</span>';
    if (!u) return '<span class="hu-txt">' + esc(s) + '</span>';
    /* R5 (Hasib): "if a product hunter adds an aliexpress image link or ebay link in image,
     * make it visible there on the time of approval" — a link that IS an image renders as the
     * image itself (lazy thumbnail, click opens the full file). AliExpress and eBay CDNs plus
     * anything ending in an image extension count; page links stay links. */
    if (huIsImageUrl(u)) {
      return '<a class="hu-imgwrap" href="' + huAttr(u) + '" target="_blank" rel="noopener noreferrer" title="' + huAttr(u) + '">' +
        '<img class="hu-img" loading="lazy" referrerpolicy="no-referrer" src="' + huAttr(u) + '" alt="evidence image"' +
        ' onerror="var p=this.parentNode;p.className=\'hu-link\';p.style.lineHeight=\'1.4\';p.textContent=p.title">' +
        '</a>';
    }
    return '<a class="hu-link" href="' + huAttr(u) + '" target="_blank" rel="noopener noreferrer">' + esc(u) + '</a>';
  }

  function huIsImageUrl(u) {
    var s = String(u).toLowerCase().split('?')[0];
    if (/\.(jpe?g|png|gif|webp|bmp|avif)$/.test(s)) return true;
    return /(^https:\/\/([a-z0-9-]+\.)*(alicdn\.com|ebayimg\.com|ibb\.co|imgur\.com|postimg\.cc|prnt\.sc|gyazo\.com))/.test(String(u).toLowerCase());
  }

  // ---------- §8.0 the UK listing clock, shown in Pakistan time ----------
  /** Europe/London wall time → the absolute instant, so 7:00 PM UK reads correctly in PKT in both
      BST and GMT. No offset is ever assumed; both are read from the runtime's own zone data. */
  function huZoneInstant(ms, tz) {
    var s = new Date(ms).toLocaleString('en-US', { timeZone: tz, hour12: false, year: 'numeric',
      month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    var m = s.match(/(\d+)\/(\d+)\/(\d+)[^\d]+(\d+):(\d+):(\d+)/);
    if (!m) { return ms; }
    return Date.UTC(Number(m[3]), Number(m[1]) - 1, Number(m[2]), Number(m[4]) % 24, Number(m[5]), Number(m[6]));
  }
  function huUkTime(hh, mm) {
    var today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' }).split('-');
    var guess = Date.UTC(Number(today[0]), Number(today[1]) - 1, Number(today[2]), hh, mm);
    var ms = guess - (huZoneInstant(guess, 'Europe/London') - guess);
    ms = guess - (huZoneInstant(ms, 'Europe/London') - ms);
    return fmtPkt(new Date(ms).toISOString(), false);
  }
  function huClockLine() {
    return 'Day 0 dummy goes live 7:00 PM UK (' + esc(huUkTime(19, 0)) + ' PKT) · the 72-hour revision ' +
      'window is 1:00–5:00 PM UK (' + esc(huUkTime(13, 0)) + '–' + esc(huUkTime(17, 0)) + ' PKT).';
  }

  // ---------- status ----------
  function huPill(rec) {
    var s = huStr(rec.approval_status);
    if (s === HU_APPROVED) return '<span class="pill hu-ok">Approved</span>';
    if (s === HU_NOT_APPROVED) return '<span class="pill hu-no">Not approved</span>';
    if (s === HU_REVISION) return '<span class="pill hu-rev">Revision required</span>';
    return '<span class="pill hu-wait">Awaiting review</span>';
  }
  /** The live column B holds seven spellings; the server folds them but keeps the raw text, so a
      row recorded as 'Already Tested ' says so instead of reading as a plain rejection. */
  function huRawNote(rec) {
    var raw = huStr(rec.approval_status_raw), canon = huStr(rec.approval_status);
    if (!raw) return '';
    if (raw.replace(/\s+/g, ' ').toUpperCase() === canon) return '';
    return '<span class="hu-meta">recorded as “' + esc(raw) + '”</span>';
  }
  function huFlags(flags) {
    if (!flags || !flags.length) return '';
    return flags.map(function (f) {
      var val = (f.value === '' || f.value === null || f.value === undefined) ? '' : huStr(f.value);
      return '<div class="hu-flag"><b>' + esc(huStr(f.criteria) || 'Criteria') + '</b>' +
        esc(huStr(f.rule)) + (val ? ' — <span class="num">' + esc(val) + '</span>' : '') + '</div>';
    }).join('');
  }

  // ============================== PRODUCT HUNT PAGE ==============================
  /* what someone had typed on the second build, and its old address, follow to this page (once) */
  try {
    var hd2 = localStorage.getItem('m98m:draft:hunting2');
    if (hd2) { if (!localStorage.getItem('m98m:draft:hunting')) { localStorage.setItem('m98m:draft:hunting', hd2); } localStorage.removeItem('m98m:draft:hunting2'); }
    if (location.hash === '#hunting2') { location.hash = 'hunting'; }
  } catch (e) {}
  VIEWS.hunting = {
    label: 'Product Hunt Page',
    icon: '<path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"/><path d="M16 16l4.5 4.5"/><path d="M11 8v6M8 11h6"/>',
    roles: HU_SUBMIT_ROLES,
    order: 15,
    render: function () {
      return '<div class="hgroup enter d1"><h1>Product <span class="goldtext">Hunt Page</span></h1>' +
          '<span class="sub">Every hunt goes to Management — an account, a lister and a deadline come back with the decision</span>' +
        '</div><!--hu-top-->' +
        '<div class="card enter d1"><div class="hd">New hunt ' +
          '<span class="hint" id="huReqHint">Everything is compulsory except the Temu link</span></div>' +
          '<div class="bd"><div id="huRevBand" style="display:none"></div>' +
            '<details class="hu-fold" id="huDeptFold"><summary>Department: <span id="huDeptNow" style="color:var(--gold-a)">New item</span><span class="s">it sets what is compulsory \u00b7 click to change</span></summary>' +
              '<div class="bd"><div class="hu-dept" id="huDeptBox">' + HU_DEPTS.map(function (d) {
                return '<button type="button" class="hu-dcard" data-dept="' + huAttr(d.key) + '"><b>' + esc(d.label) + '</b>' +
                  '<ul>' + d.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul></button>';
              }).join('') + '</div></div></details>' +
            '<div id="huAutoBand" class="hu-auto" style="display:none"></div>' +
            '<div class="hu-sec" id="huAfSec"><div class="hu-sec-h"><b>Auto-fill from two links</b>' +
              '<span>paste the prime eBay listing and the AliExpress supplier — the portal researches and fills the blocks below; type an exact phrase and Terapeak researches that phrase</span></div>' +
              '<div id="huAfLanes" class="hu-lanes" style="display:none"></div>' +
              '<div class="hu-grid"><div class="field"><label>Prime eBay link</label><input class="hu-in" id="huAfEbay" type="text" autocomplete="off" placeholder="https://www.ebay.co.uk/itm/…"></div>' +
              '<div class="field"><label>AliExpress supplier link</label><input class="hu-in" id="huAfAli" type="text" autocomplete="off" placeholder="https://www.aliexpress.com/item/…"></div>' +
              /* 20 Dec (owner): "a Terapeak box where we put the exact word we want researched — it formulates all its research on that" */
              '<div class="field" style="grid-column:1/-1"><label>Terapeak research phrase <span style="font-weight:400;opacity:.7;text-transform:none;margin-left:6px">optional — the exact words Terapeak researches; empty = the portal picks the phrase from the prime title</span></label><input class="hu-in" id="huAfKw" type="text" autocomplete="off" maxlength="60" placeholder="e.g. ice cube tray"></div></div>' +
              '<div class="hu-btns" style="margin-top:8px"><button type="button" class="btn-gold" id="huAfGo">Auto-fill</button>' +
              '<button type="button" class="minibtn" id="huAfClear" title="Empty the links, every box the auto-fill filled, the source chips and the graphs">Clear</button>' +
              '<span class="hu-hint" id="huAfMsg" style="margin-top:0">eBay research starts as soon as the eBay link is pasted. Terapeak (30 days, 90 days, 2 years), the suppliers and the writing follow from Hasib\u2019s Chrome. Under every filled box, blue chips open the page each number came from.</span></div>' +
              '<div id="huAfTrack" class="hu-track" style="display:none"></div>' +
              '<div id="huAfSup" class="hu-tp" style="display:none"></div>' +
              '<div id="huAfTp" class="hu-tp" style="display:none"></div></div>' +
            '<div id="huPvBand" style="display:none;margin:10px 0"></div>' + HU_SECTIONS.slice(0, -1).map(huSection).join('') +
            /* 26 Dec 2026: the ways to sell (the old Projected profit card, rebuilt) sit inside the form, above the Comment box */
            '<div class="hu-sec" id="huWaysSec"><div class="hu-sec-h"><b>8 \u00b7 Ways to sell</b><span>the profit by CPC, by General and in a sale event, at their price, + \u00a32 and + \u00a33</span></div>' +
              '<div class="hu-grid"><div class="field"><label>Their postage</label><input class="hu-in" id="huTheirShip" type="text" inputmode="decimal" autocomplete="off" placeholder="0">' +
                '<div class="hu-hint">What their buyer pays on top of the price; 0 when postage is free.</div></div>' +
              '<div class="field"><label>Shipping to us (optional)</label><input class="hu-in" id="huShip" type="text" inputmode="decimal" autocomplete="off">' +
                '<div class="hu-hint">Added to the source price.</div></div></div>' +
              '<div id="huCalcBody" class="hb" style="margin-top:10px"></div></div>' +
            huSection(HU_SECTIONS[HU_SECTIONS.length - 1]) +
            '<div id="huDupBand" style="display:none;margin:10px 0"></div>' +
            '<div class="hu-btns"><button class="btn-gold" id="huSend">Submit hunt</button>' +
              '<button class="minibtn" id="huDupBtn">Check for duplicates</button>' +
              '<button class="minibtn" id="huClear">Clear form</button>' +
              '<span class="hu-hint" style="margin-top:0">Nothing is listed until Management approves it.</span></div>' +
          '</div>' +
        '</div>' +
        /* 25 Dec 2026 (owner: "wrap these up; if it adds no value here, remove it"): kept, closed, because it is where a
           hunter reads the decision and presses Revise; a person with no hunts of their own does not see the box */
        '<details class="hu-fold enter d3" id="huMineFold" style="margin-top:16px;display:none"><summary>My hunts <span class="s" id="huMineSum"></span></summary>' +
          '<div class="bd"><div class="hu-btns" id="huMineBoxes" style="margin:4px 0 10px"></div><div id="huMineBody"></div></div></details>' +
        huPvArchCard('d4');
    },
    init: function () {
      huWireForm();
      huApplyDept();
      huAfWire();
      huLoadMine();
      huPvArchLoad();
      try { if (window.__huOpenMine) { window.__huOpenMine = 0; HU_MINE_WANT = HU_REVISION; huEl('huMineFold').open = true; } } catch (e) {}
      if (huHas(HU_QUEUE_ROLES, huRole()) || huWideHunter()) {
        api('huntQueue').then(function (d) {
          var hs = (d && d.hunts) || [];
          var ret = hs.filter(huIsReturned).length;
          huCount('huntQueue', hs.length - ret);
          huCount('huntRevised', ret);
        }).catch(function () {});
      }
      /* Deep-link from the Revisions page: it stores the hunt to fix and sends us here. Drop the
         record straight into the revise map and open revise mode now — no wait for "My hunts" to
         load — so the hunter lands on the pre-filled form. */
      try {
        var pend = localStorage.getItem('m98m:reviseHunt');
        if (pend) {
          localStorage.removeItem('m98m:reviseHunt');
          var p = JSON.parse(pend);
          if (p && p.id && p.rec) { HU_MINE[huStr(p.id)] = p.rec; huStartRevise(huStr(p.id)); }
        }
      } catch (e) {}
      /* 19 Dec 2026: "Hunt this" on Hunting intelligence pre-fills the form with the candidate (title, keyword,
         category, prime link and price, competitor count, supplier links where the fleet or the reader knows
         them). The hunter completes Terapeak and the rest; on submit the candidate is marked hunted with the id.
         25 Dec 2026 (owner: "finalise a product with a click — its information goes to the hunt page by itself and
         is submitted per the hunting submission criteria"): a product FINALISED there (fill.auto) arrives with its
         identical suppliers only; both links go into Auto-fill, whose run starts by itself, and huAutoStart then
         submits the hunt once every required box is full. What the Hunting page handed over counts as auto-filled,
         so the better figure from the research (Terapeak, the supplier's live price, the written title) replaces it. */
      try {
        var hp = localStorage.getItem('m98m:hiPrefill');
        if (hp) {
          localStorage.removeItem('m98m:hiPrefill');
          var fill = JSON.parse(hp);
          if (fill && fill.columns) {
            if (fill.auto) { if (HU_AF_TIMER) { clearInterval(HU_AF_TIMER); HU_AF_TIMER = 0; } HU_AF = null; HU_AF_SET = {}; HU_AF_SRC = {}; huResetForm(); }
            HU_DEPT = 'Consistent'; huApplyDept();
            huFillFromRec(fill.columns, false);
            if (fill.auto) { Object.keys(fill.columns).forEach(function (c) { var hv = huStr(fill.columns[c]); if (hv && c !== 'Comment' && (fill.hand || []).indexOf(c) < 0) { HU_AF_SET[c] = hv; } }); }   /* 1 Jan 2027: fill.hand = suppliers a person chose; the research leaves them */
            HU_HI_ITEM = huStr(fill.item_id);
            huCalcSoon();
            /* 20 Dec: the eBay link goes into Auto-fill too, so the eBay side and Terapeak research start at once.
               25 Dec: the identical supplier's link goes in FIRST, so the eBay link's arrival starts the whole run
               (supplier read, Terapeak, the writing) without a press */
            var ae = huEl('huAfEbay'), aa = huEl('huAfAli');
            if (aa && fill.auto && fill.autofill_ali) { aa.value = fill.autofill_ali; }
            if (ae && fill.autofill_ebay) { ae.value = fill.autofill_ebay; ae.dispatchEvent(new Event('input', { bubbles: true })); }
            if (fill.auto) { huAutoStart(fill); }
            else { toast('Pre-filled from Hunting intelligence — paste the AliExpress main supplier link in Auto-fill, check every block, then Submit.'); }
          }
        }
      } catch (e) {}
    }
  };

  /* 19 Dec 2026 (Hunting intelligence): the time tracker — the clock starts at the first keystroke in the form and
     stops when the hunt is saved; the engine keeps minutes per hunt (KPI: ≤ 40 min). A candidate that came from the
     intelligence page is marked hunted with the new hunt id. */
  var HU_TIME_TOKEN = '', HU_HI_ITEM = '';
  function huTimeTouch() {
    if (HU_TIME_TOKEN) { return; }
    HU_TIME_TOKEN = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    api('hiTimeMark', { phase: 'start', token: HU_TIME_TOKEN }).catch(function () {});
  }
  function huTimeEnd(huntId) {
    var tok = HU_TIME_TOKEN, item = HU_HI_ITEM;
    HU_TIME_TOKEN = ''; HU_HI_ITEM = '';
    if (tok) { api('hiTimeMark', { phase: 'end', token: tok, hunt_id: huStr(huntId) }).catch(function () {}); }
    if (item && huStr(huntId)) { api('hiDecide', { item_id: item, status: 'hunted', hunt_id: huStr(huntId) }).catch(function () {}); }
  }

  /* 25 Dec 2026 (owner: "finalise a product with a click — all its information goes to the hunt page by itself and is
     submitted per the hunting submission criteria"). A product finalised on the Hunting page arrives with everything
     known and both links in Auto-fill, whose run starts by itself. This watcher waits for that run and then submits
     ONCE, exactly as a press on Submit would — the same required boxes, the same number check, the same duplicate and
     policy-violation checks — and only when every required box is full. When the research has ended and a box is
     still empty, when a check raises a warning, or when the hunter types in the form, it stops and says exactly what
     is needed: nothing is ever submitted half-filled. The saved hunt goes to the review queue like any other. */
  var HU_AUTO = null, HU_AUTO_SNAP = null, HU_AUTO_SENT = false;
  function huAutoBand(html, kind) {
    var el = huEl('huAutoBand'); if (!el) { return; }
    el.style.display = html ? '' : 'none';
    el.className = 'hu-auto' + (kind ? ' ' + kind : '');
    el.innerHTML = html || '';
    var x = huEl('huAutoStop');
    if (x) { x.onclick = function () { huAutoStop('<b>Stopped.</b> Check the boxes and press Submit yourself when you are ready.'); }; }
  }
  function huAutoStop(html, kind) {
    if (HU_AUTO && HU_AUTO.timer) { clearInterval(HU_AUTO.timer); }
    HU_AUTO = null;
    huAutoBand(html || '', kind || 'stop');
  }
  /* what a press on Submit would refuse now: every required box that is empty, and a price box without a number */
  function huAutoMissing() {
    var need = huRequiredCols(), miss = [], i, f;
    for (i = 0; i < need.length; i++) { if (!huValue(need[i])) { f = huFieldFor(need[i]); miss.push((f && f.label) || need[i]); } }
    for (i = 0; i < HU_PRICE_COLS.length; i++) {
      if (huValue(HU_PRICE_COLS[i]) && huFirstNumber(huValue(HU_PRICE_COLS[i])) === null) { f = huFieldFor(HU_PRICE_COLS[i]); miss.push(((f && f.label) || HU_PRICE_COLS[i]) + ' (needs a number)'); }
    }
    return miss;
  }
  function huAutoList(miss) { return '<ul>' + miss.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>'; }
  function huAutoStart(fill) {
    if (HU_AUTO && HU_AUTO.timer) { clearInterval(HU_AUTO.timer); }
    HU_AUTO = { t0: Date.now(), timer: 0 }; HU_AUTO_SENT = false;
    HU_AUTO_SNAP = { item: huStr(fill.item_id) };          /* marks the form as holding a finalised product (huSubmit keeps its boxes safe) */
    if (!fill.autofill_ali) {
      huAutoStop('<b>Finalised from the Hunting page \u2014 but no identical supplier is proven for this product yet.</b> The eBay research has started by itself. Paste the AliExpress main supplier link in Auto-fill (the same product only), complete the boxes and press Submit.', 'stop');
      return;
    }
    huAutoBand('<b>Finalising this hunt\u2026</b> the research runs by itself (eBay, Terapeak, the supplier, the writing). The hunt is submitted once every required box is full' +
      (Number(fill.identical) < 3 ? ' \u2014 ' + (Number(fill.identical) || 1) + ' supplier(s) came with it, so Product Link ' + (Number(fill.identical) >= 2 ? '3 is' : '2 and 3 are') + ' yours to add' : '') +
      '. <button type="button" class="minibtn" id="huAutoStop">Stop \u2014 I will submit myself</button>', 'run');
    HU_AUTO.timer = setInterval(huAutoTick, 2000);
  }
  function huAutoTick() {
    var a = HU_AUTO; if (!a) { return; }
    if (!huEl('huAfSec')) { clearInterval(a.timer); HU_AUTO = null; return; }          /* the hunter left the page */
    var af = HU_AF, el = Date.now() - a.t0, miss = huAutoMissing(), st = (af && af.stages) || {};
    var runEnded = !!(af && af.doneMs);                                               /* suppliers + writing done, or failed */
    var tpEnded = !!(af && (af.tpShown || st.tp || (af.tpJob && af.tpJob.status === 'error'))) || el > 600000;
    if (!miss.length && runEnded) {
      /* every required box is full and the research has ended: one submit, the form's own checks included */
      clearInterval(a.timer); HU_AUTO = null;
      HU_AUTO_SENT = true;
      huAutoBand('<b>Every required box is full \u2014 submitting the hunt\u2026</b>', 'run');
      /* the form is complete: the research's late look for Terapeak stops, so it cannot pour into the emptied form */
      if (HU_AF_TIMER) { clearInterval(HU_AF_TIMER); HU_AF_TIMER = 0; }
      huSubmit.call(huEl('huSend'));
      /* a duplicate or policy warning keeps the form as it is: say so instead of pressing a second time */
      var n = 0, w = setInterval(function () {
        n++;
        if (!HU_AUTO_SENT || !huEl('huAfSec')) { clearInterval(w); return; }          /* saved (or refused: the save's own note shows) */
        if (!huValue('Title')) { clearInterval(w); return; }                           /* the form emptied: the save is on its way */
        var db = huEl('huDupBand'), pb = huEl('huPvBand');
        var dup = !!(db && db.style.display !== 'none' && /REJECTED before|hunted before/.test(db.textContent || ''));
        var pv = !!(pb && pb.style.display !== 'none' && pb.querySelector('.pv-c'));
        if (!dup && !pv && n < 60) { return; }                                         /* the checks are still answering */
        clearInterval(w); HU_AUTO_SENT = false;
        huAutoBand('<b>Not submitted by itself \u2014 ' + (pv ? 'a violation warning stands' : dup ? 'this product was hunted before' : 'the checks did not answer') + '.</b> ' + (pv || dup ? 'Read the note on the form; if the product is right, press Submit yourself.' : 'Press Submit yourself.'), 'stop');
      }, 1000);
      return;
    }
    if (af && af.status === 'error' && runEnded && miss.length) {
      huAutoStop('<b>Not submitted \u2014 the supplier read could not finish.</b> Still empty:' + huAutoList(miss) + 'Fill these, then press Submit.', 'stop'); return;
    }
    if (runEnded && tpEnded && miss.length) {
      huAutoStop('<b>Not submitted \u2014 the research has finished and ' + miss.length + ' required box(es) are still empty:</b>' + huAutoList(miss) + 'Fill these, then press Submit.', 'stop'); return;
    }
    if (!af && el > 45000) {
      huAutoStop('<b>Not submitted \u2014 the research did not start.</b> Press Auto-fill, then Submit when the boxes are full.' + (miss.length ? ' Still empty:' + huAutoList(miss) : ''), 'stop'); return;
    }
    if (el > 720000) {
      huAutoStop('<b>Not submitted \u2014 the research is taking too long.</b>' + (miss.length ? ' Still empty:' + huAutoList(miss) : '') + ' Fill what is missing, then press Submit.', 'stop');
    }
  }
  /* a save has landed: a finalised hunt says so in its band; a band left from a stopped run is cleared */
  function huAutoSaved(id) {
    if (HU_AUTO_SENT) {
      HU_AUTO_SENT = false;
      huAfClear(); huAfMsg('');                    /* the two links and the finished run leave with the hunt they made */
      huAutoBand('<b>Hunt saved' + (huStr(id) ? ' \u00b7 ' + esc(huStr(id)) : '') + '</b> \u2014 finalised from the Hunting page and now in the review queue. It is on your list below.', 'ok');
    }
    else if (huEl('huAutoBand') && huEl('huAutoBand').style.display !== 'none' && !HU_AUTO) { huAutoBand('', ''); }
  }
  /* the hunter's own typing takes the form back: nothing is submitted over a person's edit */
  if (!window.__huAutoTyped) {
    window.__huAutoTyped = 1;
    document.addEventListener('input', function (ev) {
      if (!HU_AUTO || !ev.isTrusted || !ev.target || !ev.target.closest || !ev.target.closest('#mainView')) { return; }
      huAutoStop('<b>You changed a box \u2014 the hunt will not submit itself.</b> Press Submit when you are ready.', 'stop');
    }, true);
  }

  /* 19 Dec 2026 (owner): hunt auto-fill. The hunter pastes the prime eBay link and the AliExpress link; huntAutofill
     researches the eBay side at once (Browse API) and queues the AliExpress side + the writing for the hourly pass in
     Hasib's Chrome. Only EMPTY boxes are filled; the title draft is replaced by the written title only if untouched. */
  var HU_AF = null, HU_AF_TIMER = 0;
  /* HU_AF_SET: what the auto-fill itself put in each box. A later, better source (Terapeak's 30 days over eBay's
     all-time counts; the written title over the draft) replaces a box only while it still holds the auto-fill's value —
     anything the hunter typed is never overwritten. */
  var HU_AF_SET = {};
  function huAfMsg(t) { var el = huEl('huAfMsg'); if (el) { el.textContent = t; } }
  function huAfApply(fields, draftTitle, src) {
    var i, f, el, v;
    for (i = 0; i < HU_FLAT.length; i++) {
      f = HU_FLAT[i]; el = huEl(f.id); v = fields[f.col];
      if (!el || v == null || huStr(v) === '') { continue; }
      var cur = huStr(el.value);
      if (cur === '' || (HU_AF_SET[f.col] != null && cur === HU_AF_SET[f.col]) || (f.col === 'Title' && draftTitle && cur === huStr(draftTitle))) {
        el.value = huStr(v); HU_AF_SET[f.col] = huStr(v);
      }
      huAfGraphPreview(f, el);
    }
    if (src) { huAfChips(src); }
    huCalcSoon();
    huAfTrackRender();
  }
  /* 20 Dec (owner: "I still don't see where the graph shows"): a Terapeak graph address in a box draws the graph right under
     that box, as well as in the Terapeak panel */
  function huAfGraphPreview(f, el) {
    var v = huStr(el.value), id = f.id + 'Img', box = huEl(id);
    if (!/^https:\/\/m98m-engine\.m98m786\.workers\.dev\/hi\/img\/[a-z0-9]{24}\.svg$/.test(v)) { if (box) { box.remove(); } return; }
    if (!box) {
      box = document.createElement('a'); box.id = id; box.className = 'hu-imgwrap'; box.target = '_blank'; box.rel = 'noopener noreferrer'; box.style.cssText = 'display:block;margin-top:6px;max-width:720px';
      var after = huEl(f.id + 'Src') || el; after.parentNode.insertBefore(box, after.nextSibling);
    }
    if (box.href !== v) { box.href = v; box.innerHTML = '<img class="hu-img" style="max-width:100%;max-height:260px" src="' + esc(v) + '" alt="Terapeak graph">'; }
  }
  /* 27 Dec 2026 (owner, on a run that said "running 7:03": "what the hell is it taking so long"). Both readers had
     stopped before the press: the Terapeak Chrome was no longer connected and an AliExpress robot check was waiting.
     The engine now knows each reader's last sign of life and its own word, and the page says it: a strip at the top of
     this box before any press, and the stage's own row instead of "running". */
  var HU_LANES = null, HU_LANES_T = 0;
  function huUkClock(iso) { var t = Date.parse(iso || ''); if (!isFinite(t)) { return ''; } try { return new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  /* a stopped lane in words: t = the row's state, d = what happened and what to do, s = the strip's line. null = working */
  function huLaneWord(kind, L) {
    if (!L || !L.off) { return null; }
    var since = L.since ? ' since ' + huUkClock(L.since) + ' UK' : '';
    if (kind === 'tp') {
      /* which Chrome it is comes from the engine (HA_TP_WHERE), so the page never names a computer of its own */
      var where = L.where ? ' on ' + L.where : '';
      if (L.why === 'signedout' || L.why === 'check' || L.why === 'limit') {
        return { t: 'later \u00b7 not needed to submit', d: 'Terapeak is on hold' + since + '; this keyword is read by itself when it is back',
          s: L.why === 'limit' ? '<b>Terapeak is closed for today.</b> eBay\u2019s own number of reads a day is used up; it opens again at about 08:00 UK.'
            : '<b>' + (L.why === 'check' ? 'eBay asks for its security check in the Chrome that reads Terapeak' : 'eBay is not signed in as Hafiza in any Chrome the reader knows') + since + '.</b> ' + (L.why === 'check' ? '' : 'It has looked in all of them. ') + 'To do once: open ' + esc(L.where || 'its computer') + ', open eBay Seller Hub in Chrome, ' + (L.why === 'check' ? 'pass the check and ' : '') + 'sign in with \u201cStay signed in\u201d ticked, then press the box below. Until then nothing opens eBay there' + (L.until ? '; the reader looks by itself at ' + esc(huUkClock(L.until)) + ' UK' : '') + '.', sign: L.why !== 'limit' };
      }
      return L.why === 'browser'
        ? { t: 'stopped · Terapeak Chrome not connected', d: 'the Terapeak Chrome' + where + ' is not connected' + since + ' — open Chrome there and this read lands by itself', s: '<b>Terapeak is not available.</b> The Terapeak Chrome is not connected' + since + '.' + (L.where ? ' It is the Chrome on ' + esc(L.where) + ': open Chrome there.' : ' Open Chrome on its computer.') + ' Until then a hunt comes without Terapeak and without Demand Insights; everything else fills as usual.' }
        : { t: 'stopped · Terapeak reader not answering', d: 'the Terapeak reader on the office PC has not answered' + since, s: '<b>Terapeak is not available.</b> The Terapeak reader on the office PC has not answered' + since + ': the PC may be asleep, or the reader stopped. Until then a hunt comes without Terapeak and without Demand Insights.' };
    }
    return L.why === 'browser'
      ? { t: 'stopped · office Chrome not connected', d: 'the supplier reader cannot reach the office PC\u2019s Chrome' + since + ' — open Chrome on the office PC', s: '<b>Supplier pages cannot be read.</b> The supplier reader cannot reach the office PC\u2019s Chrome' + since + '. Open Chrome on the office PC. Until then source price, image, title and description stay empty.' }
      : { t: 'stopped · supplier reader not answering', d: 'the supplier reader on the office PC has not answered' + since, s: '<b>Supplier pages cannot be read.</b> The supplier reader on the office PC has not answered' + since + ': the PC may be asleep, or the reader stopped. Until then source price, image, title and description stay empty.' };
  }
  function huLanesRender() {
    var host = huEl('huAfLanes'); if (!host) { return; }
    var L = HU_LANES, out = [], soft = [];
    if (huEl('huTpSigned') && huEl('huTpSigned').disabled) { return; }          /* the reader is looking right now: its answer draws the strip */
    if (L) {
      var a = huLaneWord('tp', L.tp), b = huLaneWord('ali', L.ali);
      /* what to do about Terapeak is Management's; a hunter reads one calm line and carries on */
      if (a && huMgmt()) { out.push(a.s + ' Hunts can be submitted meanwhile.' + (a.sign ? '<div><button type="button" class="minibtn" id="huTpSigned">I have signed in</button><span id="huTpSaid">' + esc(HU_TP_SAID) + '</span></div>' : '')); }
      else if (a) { soft.push('<b>Terapeak is on hold.</b> Carry on as usual: its five boxes are not needed to submit.'); }
      if (b) { out.push(b.s); }
      else if (L.ali && L.ali.robot) { out.push('<b>AliExpress is asking for a robot check</b> in the office PC\u2019s Chrome since ' + esc(huUkClock(L.ali.robot)) + ' UK. Slide it in the tab called \u201cCAPTCHA Verification\u201d. A hunt\u2019s supplier page is still tried; if AliExpress refuses it too, the hunt waits for the slide.'); }
    }
    host.style.display = out.length || soft.length ? '' : 'none';
    host.innerHTML = out.map(function (x) { return '<div class="hu-lane">' + x + '</div>'; }).join('') + soft.map(function (x) { return '<div class="hu-lane soft">' + x + '</div>'; }).join('');
    var sb = huEl('huTpSigned');
    if (sb) { sb.onclick = function () { window.m98mTpCheck(sb, huEl('huTpSaid'), function (lanes, said) { HU_TP_SAID = said; HU_LANES = lanes || HU_LANES; sb.disabled = false; huLanesRender(); }); }; }
    huReqMarks();
  }
  var HU_TP_SAID = '';
  /* "I have signed in": the reader opens Terapeak once, now. Its answer comes within two minutes or so. Also used by the
     Hunting dashboard's line (view-huntIntel.js) */
  window.m98mTpCheck = function (btn, say, done) {
    var t0 = Date.now(), put = function (x) { if (say) { say.textContent = x; } };
    btn.disabled = true; put('The reader is looking\u2026 up to three minutes.');
    api('huntTpCheck', {}).then(function (d) {
      var L0 = ((d && d.lanes) || {}).tp || {}, n0 = Number(L0.tries) || 0;
      if (!d.out) { done(d.lanes, ''); return; }
      var look = function () {
        setTimeout(function () {
          api('huntLanes', {}).then(function (r) {
            var lanes = (r && r.lanes) || {}, L = lanes.tp || {};
            if (L.why === 'browser') { done(lanes, 'Chrome on that computer is not connected to Claude: open it there, then press again.'); }
            else if (L.why !== 'signedout' && L.why !== 'check') { toast('Terapeak reads again.'); done(lanes, ''); }
            else if ((Number(L.tries) || 0) > n0) { done(lanes, L.why === 'check' ? 'eBay still shows its security check on that Chrome.' : 'eBay still shows its sign-in page on that Chrome.'); }
            else if (Date.now() - t0 > 240000) { done(lanes, 'No answer yet; the reader looks as soon as it is free.'); }
            else { look(); }
          }).catch(look);
        }, 6000);
      };
      look();
    }).catch(function (e) { btn.disabled = false; put(String((e && e.message) || e)); });
  };
  function huLanesAsk() { api('huntLanes', {}).then(function (d) { HU_LANES = (d && d.lanes) || null; huLanesRender(); }).catch(function () {}); }
  /* the stage tracker: what is done, what is running, what is queued — with the time each took or usually takes */
  var HU_AF_TICK = 0, HU_AF_LASTAUTO = '';   /* the last pair of links whose run started by itself */
  /* 27 Dec 2026 (owner: "Fix it" — a timed run took 65 s, not 25: a new eBay link pasted beside the last item's
     AliExpress link started a whole run on that wrong pair, and the right run waited behind it on the one supplier
     reader). HU_AF_BASE is the pair of links that last belonged together: the last run's, or what the form held just
     before the hunter's first edit (the draft keeper pours an old pair back 350 ms after the page is drawn, without
     any event). A run starts by itself only when both links are new against it, or neither is (the same pair, a new
     phrase); with one new link beside one old link the page waits for the other link, or for the Auto-fill button. */
  var HU_AF_BASE = null, HU_AF_EDITED = false;
  function huAfEbId(v) { v = huStr(v); var m = v.match(/\/itm\/(?:[^\/?#]*\/)?(\d{9,15})/) || v.match(/(?:^|\D)(\d{12})(?:\D|$)/); return m ? m[1] : ''; }
  function huAfAliId(v) { var m = huStr(v).match(/\/item\/(?:[^\/?#]*\/)?(\d{7,})/); return m ? m[1] : ''; }
  function huAfBaseTake() { HU_AF_BASE = { eb: huAfEbId((huEl('huAfEbay') || {}).value), al: huAfAliId((huEl('huAfAli') || {}).value) }; }
  function huFmtS(ms) { var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
  function huAfTrackRender() {
    var host = huEl('huAfTrack'); if (!host) { return; }
    var a = HU_AF;
    if (!a || !a.t0) { host.style.display = 'none'; host.innerHTML = ''; if (HU_AF_TICK) { clearInterval(HU_AF_TICK); HU_AF_TICK = 0; } return; }
    /* 20 Dec: the pages file price, image and the backups themselves; the reader's own writing (title + description) lands
       last as stage 'write' — the run counts as finished when the suppliers are done AND the writing is in (or 3 minutes passed) */
    var now = Date.now(), el = now - a.t0, st = a.stages || {}, typ = a.typical || {}, err = a.status === 'error';
    var done = a.status === 'done' && (!!st.write || el > 180000);
    var ebayMs = a.ebayMs || 0, base = ebayMs;   /* stage times from the engine count from the job's creation = the press + the eBay read */
    var rows = [
      { k: 'ebay', label: 'eBay market read', d: (a.ebayBoxes || 0) + ' boxes · ' + (a.read || 0) + ' listings' + (a.cached ? ' · saved research' : ''), done: true, ms: ebayMs },
      { k: 'tp', label: 'Terapeak 30 days · 90 days · 2 years + graphs', d: st.tp && st.tp.cached ? 'from a saved reading' : (a.tpJob && a.tpJob.status === 'error') ? 'this keyword could not be read \u00b7 its boxes are not needed to submit' : (done && !st.tp) ? 'late — still reading in the Terapeak Chrome; it lands here by itself' : 'read in the Terapeak Chrome', done: !!st.tp, ms: st.tp ? base + st.tp.ms : 0, run: !st.tp && !err && !(a.tpJob && a.tpJob.status === 'error'), fail: !st.tp && a.tpJob && a.tpJob.status === 'error' },
      /* 27 Dec: a main stage that met a robot check is not "done" (it showed "done" with empty boxes once the job was taken again) */
      { k: 'main', label: 'Main supplier · source price · image', d: a.api ? 'read from AliExpress' : 'read in Hasib\u2019s Chrome', done: (!!st.main && !st.main.robot) || done, ms: st.main ? base + st.main.ms : 0, run: (!st.main || !!st.main.robot) && !done && !err },
      !a.api ? null : { k: 'backups', label: 'Links 2 and 3 · the same photo on AliExpress', d: 'picture search, each supplier read live', done: !!st.backups || done, ms: st.backups ? base + st.backups.ms : 0, run: !st.backups && !done && !err },
      { k: 'write', label: 'Listing title + description', d: 'written from the prime listing and the supplier page', done: !!st.write || done, ms: st.write ? base + st.write.ms : 0, run: !!st.main && !st.main.robot && !st.write && !done && !err },
    ].filter(Boolean);
    var filled = 0; for (var i = 0; i < HU_FLAT.length; i++) { var x = huEl(HU_FLAT[i].id); if (x && huStr(x.value)) { filled++; } }
    var pct = Math.round(100 * filled / Math.max(1, HU_FLAT.length));
    /* 27 Dec: a stage whose reader is not there (its own word, or silence) is "stopped", never "running" */
    var ln = HU_LANES || {}, offTp = huLaneWord('tp', ln.tp), offAli = huLaneWord('ali', ln.ali);
    var stopOf = function (r) { return r.done ? null : r.k === 'tp' ? offTp : (r.k === 'main' && a.api) || r.k === 'backups' ? null : (r.k === 'main' || r.k === 'write') ? offAli : null; };
    var robotOf = function (r) { return !r.done && r.k === 'main' && ((st.main && st.main.robot && a.status === 'pending') || !!a.robotHold); };
    var waits = rows.filter(function (r) { return !r.done && r.k !== 'ebay'; });
    var tpOnly = waits.length > 0 && waits.every(function (r) { return r.k === 'tp' && (stopOf(r) || r.fail); });
    var held = waits.length > 0 && waits.every(function (r) { return stopOf(r) || robotOf(r) || (r.k === 'write' && robotOf(rows[2])) || (r.k === 'tp' && r.fail); });
    var remain = 0; rows.forEach(function (r) { if (!r.done && !stopOf(r) && typ[r.k]) { remain = Math.max(remain, base + typ[r.k] - el); } });
    var eta = done ? 'finished in ' + huFmtS(a.doneMs || el) : err ? 'stopped — see the note' : tpOnly ? 'ready · Terapeak comes later' : held ? 'stopped — see the red lines' : remain > 0 ? 'about ' + huFmtS(remain) + ' to go' : (Object.keys(typ).length ? (el > 90000 ? 'taking longer than usual' : 'finishing') : 'usually under 2 minutes');
    host.style.display = '';
    host.innerHTML = '<div class="hu-track-h"><span>Auto-fill progress · ' + filled + ' of ' + HU_FLAT.length + ' boxes filled · ' + huFmtS(el) + (a.pre ? ' since the links were pasted' : ' since the press') + '</span><span class="hu-track-eta">' + esc(eta) + '</span></div>' +
      '<div class="hu-bar"><i style="width:' + pct + '%"></i></div>' +
      rows.map(function (r) {
        var cls = r.done ? 'done' : r.run ? 'run' : '', t;
        /* 20 Dec: a stage stopped by an AliExpress human check says so (it used to show "done" with empty boxes) */
        var rb = (r.k === 'main' || r.k === 'backups') && st[r.k] && st[r.k].robot;
        if (rb && r.k === 'main' && a.status === 'pending') { cls = 'fail'; t = 'waiting · robot check'; r.d = 'AliExpress asks for a human check — tick it in Hasib\u2019s Chrome; this hunt runs again by itself'; }
        else if (rb && r.k === 'backups') { cls = 'fail'; t = 'stopped · robot check'; r.d = 'AliExpress asked for a human check — tick it in Hasib\u2019s Chrome; add links 2 and 3 by hand for this hunt'; }
        else if (r.done) { t = r.ms ? 'done · ' + huFmtS(r.ms) : (r.k === 'ebay' ? 'done' : 'done · ' + huFmtS(el)); }
        else if (r.fail) { cls = ''; t = 'later \u00b7 not needed to submit'; }
        else if (stopOf(r)) { cls = r.k === 'tp' ? '' : 'fail'; t = stopOf(r).t; r.d = stopOf(r).d; }
        else if (r.k === 'write' && robotOf(rows[2])) { cls = 'fail'; t = 'waiting · robot check'; r.d = 'written once the supplier page can be read'; }
        else if (r.run && a.robotHold && (r.k === 'main' || r.k === 'backups')) { cls = 'fail'; t = 'waiting · robot check'; r.d = 'AliExpress asks for a human check — tick it in Hasib\u2019s Chrome; the reader carries on by itself'; }
        else if (r.run && a.status === 'pending' && r.k === 'main') { cls = ''; t = 'queued · ' + huFmtS(el); r.d = 'the AliExpress reader is finishing another hunt — one at a time'; }
        else if (r.run) {
          t = 'running ' + huFmtS(el) + (typ[r.k] ? ' · usually ' + huFmtS(base + typ[r.k]) : '');
          /* a reader that has not looked at its queue for a while is restarting or busy: say it, with the seconds */
          var lane = r.k === 'tp' ? ln.tp : ln.ali;
          /* 28 Dec: AliExpress itself did not answer for this link, so the office Chrome is reading the page: said in its own words */
          if (r.k === 'main' && a.note && /AliExpress did not answer/.test(a.note)) { r.d = a.note; }
          else if (lane && lane.age > 40 && el > 20000) { r.d = 'its reader last looked ' + huFmtS(lane.age * 1000) + ' ago — restarting, or busy with another hunt'; }
          else if (r.k === 'main' && ln.ali && ln.ali.robot) { r.d = 'a robot check waits in the office Chrome — this supplier page is tried all the same'; }
        }
        else if (err) { t = 'not run'; }
        else { t = 'queued' + (typ[r.k] ? ' · usually ' + huFmtS(base + typ[r.k]) : ''); }
        return '<div class="hu-track-r ' + cls + '"><span class="st"></span><span>' + esc(r.label) + ' <span class="d">' + esc(r.d) + '</span></span><span class="t">' + esc(t) + '</span></div>';
      }).join('');
    if ((done || err) && HU_AF_TICK) { clearInterval(HU_AF_TICK); HU_AF_TICK = 0; }
    else if (!done && !err && !HU_AF_TICK) { HU_AF_TICK = setInterval(huAfTrackRender, 1000); }
  }
  /* 19 Dec 2026 (owner: "how do I cross-verify your data?"): short blue chips under every auto-filled box — one click opens
     the exact page the number was taken from (the listing, the search, the Terapeak range, the supplier page). */
  var HU_AF_SRC = {};
  function huAfChips(src) {
    Object.keys(src || {}).forEach(function (col) { HU_AF_SRC[col] = src[col]; });
    for (var i = 0; i < HU_FLAT.length; i++) {
      var f = HU_FLAT[i], el = huEl(f.id); if (!el) { continue; }
      var box = huEl(f.id + 'Src');
      var list = HU_AF_SRC[f.col] || [];
      if (!list.length) { if (box) { box.remove(); } continue; }
      if (!box) { box = document.createElement('div'); box.id = f.id + 'Src'; box.className = 'hu-src'; el.parentNode.insertBefore(box, el.nextSibling); }
      box.innerHTML = '<span class="hu-src-k">Check</span>' + list.map(function (c) {
        return '<a class="hu-chip" href="' + esc(c[1]) + '" target="_blank" rel="noopener noreferrer">' + esc(c[0]) + '</a>';
      }).join('');
    }
  }
  /* ================= THE DECISION BRIEF (26 Dec 2026, owner's six-part request) =================
     Under the two links: the verdict, the Terapeak charts with what each period says and one concluding principle,
     the prime listing's own sales history (eBay's purchase-history page and the Demand Insights panel on it), the
     life cycle, the crowding and the room above the market. Lower down, before the Comment box: the ways to sell
     (CPC, General, each in a sale event) at their price, + £2 and + £3, worked by the hunters' calculator.
     Everything comes from ONE engine read (huntBrief): this page only draws. */
  var HU_BR = { ctx: {}, d: null, sig: '', psig: '', at: 0, seq: 0, t: 0, poll: 0, until: 0, period: 'r90', col: '', pct: 5, plots: {}, idle: '', shipSet: '' };
  var HB_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], HB_DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function hbN(n) { return n == null || !isFinite(n) ? '\u2014' : Math.round(n).toLocaleString('en-GB'); }
  function hbM(n) { return n == null || !isFinite(n) ? '\u2014' : (Number(n) < 0 ? '-' : '') + '\u00a3' + Math.abs(Number(n)).toFixed(2); }
  function hbP(x, signed) { if (x == null || !isFinite(x)) { return '\u2014'; } var v = Math.round(x * 100); return (signed && v > 0 ? '+' : '') + v + '%'; }
  /* a date i days after t0 (YYYY-MM-DD): 0 = "15 Nov", 1 = "Sat 15 Nov", 2 = "15 Nov 2026", 3 = "Nov 26" */
  function hbDay(t0, i, how) {
    var d = new Date(Date.parse(t0 + 'T12:00:00Z') + i * 864e5), dm = d.getUTCDate() + ' ' + HB_MON[d.getUTCMonth()];
    return how === 1 ? HB_DOW[d.getUTCDay()] + ' ' + dm : how === 2 ? dm + ' ' + d.getUTCFullYear() : how === 3 ? HB_MON[d.getUTCMonth()] + ' ' + String(d.getUTCFullYear()).slice(2) : dm;
  }
  function hbWhen(iso) { var t = Date.parse(iso || ''); if (!isFinite(t)) { return ''; } try { return new Date(t).toLocaleString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function hbTone(t) { return '<i class="hb-t ' + (t === 'up' ? 'up">\u25B2' : t === 'down' ? 'down">\u25BC' : t === 'flat' ? 'flat">\u25CF' : '">\u2022') + '</i>'; }
  function hbTile(k, v, sub) { return '<div class="hb-tile"><span class="k">' + esc(k) + '</span><b>' + esc(v) + '</b>' + (sub ? '<span class="s">' + esc(sub) + '</span>' : '') + '</div>'; }
  function hbHow(key, title, lines) { return '<details class="hb-how" data-keep="' + key + '"><summary>' + esc(title) + '</summary><ul>' + lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></details>'; }
  function hbLink(url, text) { return /^https:\/\//.test(String(url || '')) ? '<a class="hu-chip" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + '</a>' : ''; }
  function hbNice(max) {
    if (!(max > 0)) { return { top: 1, step: 1 }; }
    var raw = max / 4, mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), n = raw / mag, step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
    return { top: Math.ceil(max / step - 1e-9) * step, step: step };
  }
  function hbTickN(v, top) { return top >= 10000 ? (Math.round(v / 100) / 10) + 'K' : (Math.round(v * 100) / 100).toLocaleString('en-GB'); }
  function hbTickM(v) { return '\u00a3' + (Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : v.toFixed(2)); }

  /* one plot: stacked panels on ONE shared x (never two scales in one panel), a crosshair that finds the x, one tooltip
     that lists every series, a legend when there are two or more series, and the same figures as a table */
  function hbPlot(id, o) {
    var W = 760, L = 50, R = 14, n = o.x.length, slot = (W - L - R) / Math.max(1, n), y = 4, out = [], rows = [], legend = [], xc = function (j) { return L + slot * (j + 0.5); };
    var top0 = 0, botN = 0;
    o.panels.forEach(function (p, pi) {
      var top = y + 18, h = p.h, bot = top + h, vals = [], base = 0, hi, nice, t, gy;
      p.series.forEach(function (s) { s.v.forEach(function (v) { if (v != null && isFinite(v)) { vals.push(v); } }); });   /* a range's v is its upper edge */
      (p.refs || []).forEach(function (r) { vals.push(r.y); });
      var mx = vals.length ? Math.max.apply(null, vals) : 1, mn = vals.length ? Math.min.apply(null, vals) : 0;
      if (p.zero) { nice = hbNice(mx); hi = nice.top; }
      else { nice = hbNice((mx - mn) || mx || 1); base = Math.floor(mn / nice.step + 1e-9) * nice.step; hi = Math.ceil(mx / nice.step - 1e-9) * nice.step; if (hi <= base) { hi = base + nice.step; } }
      var ys = function (v) { return bot - (v - base) / (hi - base) * h; };
      if (!pi) { top0 = top; } botN = bot;
      out.push('<text class="hb-pt" x="' + L + '" y="' + (y + 11) + '">' + esc(p.title) + '</text>');
      for (t = base; t <= hi + nice.step / 1000; t += nice.step) {
        gy = Math.round(ys(t) * 10) / 10;
        out.push('<line class="hb-g" x1="' + L + '" x2="' + (W - R) + '" y1="' + gy + '" y2="' + gy + '"/><text class="hb-ax" x="' + (L - 6) + '" y="' + (gy + 3.5) + '" text-anchor="end">' + esc(p.fmt(t, hi)) + '</text>');
      }
      (o.bands || []).forEach(function (b) {
        var x0 = xc(b.i0) - slot / 2, x1 = xc(b.i1) + slot / 2;
        out.push('<rect x="' + x0.toFixed(1) + '" y="' + top + '" width="' + (x1 - x0).toFixed(1) + '" height="' + h + '" style="fill:var(--hb-grid)"/>');
        if (!pi && b.label) { out.push('<text class="hb-ax" x="' + (x1 - 4).toFixed(1) + '" y="' + (top + 12) + '" text-anchor="end">' + esc(b.label) + '</text>'); }
      });
      p.series.forEach(function (s) {
        var col = 'var(--hb-' + (s.c || 's1') + ')', d = '', pen = false, i, v, x, yy, first = -1, last = -1;
        if (s.kind === 'bar') {
          var bw = Math.min(24, Math.max(1.5, slot - 2)), rr = Math.min(4, bw / 2);
          for (i = 0; i < n; i++) {
            v = s.v[i]; if (v == null || !(v > 0)) { continue; }
            x = xc(i) - bw / 2; yy = ys(v); var hh = Math.max(1, bot - yy), r2 = Math.min(rr, hh);
            out.push('<path d="M' + x.toFixed(1) + ' ' + bot + 'V' + (yy + r2).toFixed(1) + 'q0 -' + r2.toFixed(1) + ' ' + r2.toFixed(1) + ' -' + r2.toFixed(1) + 'h' + (bw - 2 * r2).toFixed(1) + 'q' + r2.toFixed(1) + ' 0 ' + r2.toFixed(1) + ' ' + r2.toFixed(1) + 'V' + bot + 'z" style="fill:' + (s.hl && !s.hl(i) ? 'var(--hb-mute)' : col) + ';opacity:' + (s.soft ? '.42' : '1') + '"/>');
          }
        } else if (s.kind === 'range') {
          /* a shaded band between two edges: lo and v (the upper one) */
          var up = '', dn = '';
          for (i = 0; i < n; i++) { if (s.v[i] == null || s.lo[i] == null) { continue; } up += (up ? 'L' : 'M') + xc(i).toFixed(1) + ' ' + ys(s.v[i]).toFixed(1); dn = 'L' + xc(i).toFixed(1) + ' ' + ys(s.lo[i]).toFixed(1) + dn; }
          if (up) { out.push('<path d="' + up + dn + 'z" style="fill:' + col + ';opacity:.2"/>'); }
        } else {
          for (i = 0; i < n; i++) {
            v = s.v[i]; if (v == null || !isFinite(v)) { pen = false; continue; }
            d += (pen ? 'L' : 'M') + xc(i).toFixed(1) + ' ' + ys(v).toFixed(1); pen = true; if (first < 0) { first = i; } last = i;
          }
          if (s.kind === 'area' && first >= 0) { out.push('<path d="' + d + 'L' + xc(last).toFixed(1) + ' ' + bot + 'L' + xc(first).toFixed(1) + ' ' + bot + 'z" style="fill:' + col + ';opacity:.1"/>'); }
          if (d) { out.push('<path d="' + d + '" fill="none" stroke-linejoin="round" stroke-linecap="round" style="stroke:' + col + ';stroke-width:' + (s.kind === 'dash' ? '1.5' : '2') + (s.kind === 'dash' ? ';stroke-dasharray:6 4' : '') + '"/>'); }
        }
        rows.push({ name: s.name, v: s.v, lo: s.lo, vf: p.vf, kc: (s.kind === 'range' ? 'range ' : s.kind === 'bar' ? 'bar ' : s.kind === 'dash' ? 'dash ' : '') + (s.c || 's1') });
        legend.push('<span><i class="hb-k ' + (s.kind === 'range' ? 'range ' : s.kind === 'bar' ? 'bar ' : s.kind === 'dash' ? 'dash ' : '') + (s.c || 's1') + '"></i>' + esc(s.name) + '</span>');
      });
      (p.refs || []).forEach(function (r) {
        gy = ys(r.y).toFixed(1);
        out.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + gy + '" y2="' + gy + '" style="stroke:var(--text-2);stroke-width:1.5;stroke-dasharray:6 4"/><text class="hb-ax" x="' + (W - R - 2) + '" y="' + (Number(gy) - 4) + '" text-anchor="end" style="fill:var(--text-2)">' + esc(r.label) + '</text>');
      });
      (p.vrefs || []).forEach(function (r, k) {
        var vx = (L + slot * r.at).toFixed(1);
        out.push('<line x1="' + vx + '" x2="' + vx + '" y1="' + top + '" y2="' + bot + '" style="stroke:var(--text-2);stroke-width:1.5;stroke-dasharray:6 4"/><text class="hb-ax" x="' + (Number(vx) + (r.left ? -4 : 4)) + '" y="' + (top + 10 + k * 12) + '"' + (r.left ? ' text-anchor="end"' : '') + ' style="fill:var(--text-2)">' + esc(r.label) + '</text>');
      });
      (p.marks || []).forEach(function (m) {
        if (m.i < 0 || m.v == null) { return; }
        var mx2 = xc(m.i), my = ys(m.v), end = mx2 > W - 150;
        out.push('<circle cx="' + mx2.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="4" style="fill:var(--hb-' + (m.c || 's1') + ');stroke:var(--bg1);stroke-width:2"/><text class="hb-ax" x="' + (mx2 + (end ? -8 : 8)).toFixed(1) + '" y="' + Math.max(top + 9, my - 6).toFixed(1) + '"' + (end ? ' text-anchor="end"' : '') + ' style="fill:var(--text)">' + esc(m.text) + '</text>');
      });
      y = bot + 8;
    });
    (o.xt || []).forEach(function (i) { if (i >= 0 && i < n) { out.push('<text class="hb-ax" x="' + xc(i).toFixed(1) + '" y="' + (botN + 14) + '" text-anchor="middle">' + esc(o.x[i]) + '</text>'); } });
    var H = botN + 20;
    out.push('<line class="hb-cross" x1="0" x2="0" y1="' + top0 + '" y2="' + botN + '" style="display:none"/>');
    HU_BR.plots[id] = { W: W, L: L, R: R, slot: slot, n: n, xl: o.xl || o.x, rows: rows };
    var tbl = '<details class="hb-tbl" data-keep="tbl-' + id + '"><summary>The figures as a table</summary><div class="scroll"><table><thead><tr><th>' + esc(o.xname || '') + '</th>' + rows.map(function (r) { return '<th>' + esc(r.name) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      o.x.map(function (lab, i) { return '<tr><td>' + esc((o.xl || o.x)[i]) + '</td>' + rows.map(function (r) { var v = r.v[i]; return '<td>' + (v == null || !isFinite(v) ? '' : esc((r.lo ? r.vf(r.lo[i]) + ' to ' : '') + r.vf(v))) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></details>';
    return '<div class="hb-plot" data-plot="' + id + '">' + (legend.length > 1 ? '<div class="hb-leg">' + legend.join('') + '</div>' : '') +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" tabindex="0" aria-label="' + esc(o.label || '') + '">' + out.join('') + '</svg><div class="hb-tip" style="display:none"></div>' + (o.note ? '<div class="hu-hint" style="margin-top:2px">' + esc(o.note) + '</div>' : '') + tbl + '</div>';
  }
  function hbWire(host) {
    var list = host.querySelectorAll('.hb-plot'), i;
    for (i = 0; i < list.length; i++) {
      (function (el) {
        var spec = HU_BR.plots[el.getAttribute('data-plot')], svg = el.querySelector('svg'), tip = el.querySelector('.hb-tip'), cross = el.querySelector('.hb-cross'), cur = -1;
        if (!spec || !svg || !tip || !cross) { return; }
        var hide = function () { cross.style.display = 'none'; tip.style.display = 'none'; cur = -1; };
        var show = function (idx) {
          idx = Math.max(0, Math.min(spec.n - 1, idx)); cur = idx;
          var x = spec.L + spec.slot * (idx + 0.5);
          cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.style.display = '';
          while (tip.firstChild) { tip.removeChild(tip.firstChild); }
          var h = document.createElement('div'); h.className = 'hb-tip-h'; h.textContent = spec.xl[idx]; tip.appendChild(h);
          var any = false;
          spec.rows.forEach(function (r) {
            var v = r.v[idx]; if (v == null || !isFinite(v)) { return; }
            var row = document.createElement('div'), key = document.createElement('i'), b = document.createElement('b'), s = document.createElement('span');
            row.className = 'hb-tip-r'; key.className = 'hb-k ' + r.kc; b.textContent = (r.lo ? r.vf(r.lo[idx]) + ' to ' : '') + r.vf(v); s.textContent = r.name;
            row.appendChild(key); row.appendChild(b); row.appendChild(s); tip.appendChild(row); any = true;
          });
          if (!any) { var e0 = document.createElement('div'); e0.className = 'hb-tip-r'; e0.textContent = 'no sales'; tip.appendChild(e0); }
          tip.style.display = '';
          var r = svg.getBoundingClientRect(), er = el.getBoundingClientRect(), left = (x / spec.W) * r.width + (r.left - er.left), tw = tip.offsetWidth;
          tip.style.left = Math.max(0, Math.min(er.width - tw, left + (left + tw + 16 > er.width ? -tw - 12 : 12))) + 'px';
          tip.style.top = (r.top - er.top + 20) + 'px';
        };
        svg.addEventListener('pointermove', function (e) {
          var r = svg.getBoundingClientRect(), vx = (e.clientX - r.left) * spec.W / Math.max(1, r.width);
          if (vx < spec.L - 4 || vx > spec.W - spec.R + 4) { hide(); return; }
          show(Math.floor((vx - spec.L) / spec.slot));
        });
        svg.addEventListener('pointerleave', hide);
        svg.addEventListener('focus', function () { if (cur < 0) { show(spec.n - 1); } });
        svg.addEventListener('blur', hide);
        svg.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show((cur < 0 ? spec.n - 1 : cur) + (e.key === 'ArrowLeft' ? -1 : 1)); }
          else if (e.key === 'Escape') { hide(); }
        });
      })(list[i]);
    }
  }

  /* ---- what the brief is asked about: the keyword and listing of the last research, and the boxes of the form ---- */
  function huBrItem() {
    var v = huStr((huEl('huAfEbay') || {}).value) || huValue('Ebay Link'), m = v.match(/\/itm\/(?:[^\/?#]*\/)?(\d{9,15})/) || v.match(/(?:^|\D)(\d{12})(?:\D|$)/);
    return m ? m[1] : '';
  }
  function huBrParams() {
    var item = huBrItem(), c = HU_BR.ctx || {};
    var kw = (c.keyword && (!item || !c.item || c.item === item)) ? c.keyword : (huAfPhrase() || huValue('Main Keyword Terapeak link').replace(/["\u201c\u201d']/g, '').replace(/\s+/g, ' ').toLowerCase());
    if (/^https?:/i.test(kw)) { kw = ''; }
    return { keyword: kw.slice(0, 60), item_id: item, their: huValue('Prime Competitor Selling Price'), their_ship: huStr((huEl('huTheirShip') || {}).value), cost: huValue('Source Price'),
      cost_ship: huStr((huEl('huShip') || {}).value), own: huValue('E-Bey Caluclator + £4'), category: huValue('Category'), title: huValue('Title').slice(0, 120), listings: huValue('Total Competitors on main keyword'), sale_pct: HU_BR.pct };
  }
  /* every auto-fill answer names the keyword it researched and the prime listing: the brief follows that */
  function huBrCtx(d) {
    if (!d) { return; }
    HU_BR.ctx = { keyword: huStr(d.keyword), item: huStr(d.item_id), prime: d.prime || null };
    HU_BR.until = Date.now() + 5 * 60000; HU_BR.fast = Date.now() + 45000;
    var sh = huEl('huTheirShip'), p = d.prime;
    if (sh && p && p.ship != null && (huStr(sh.value) === '' || huStr(sh.value) === HU_BR.shipSet)) { sh.value = Number(p.ship) > 0 ? Number(p.ship).toFixed(2) : '0'; HU_BR.shipSet = sh.value; }
    huBrSoon(120, true);
  }
  function huBrSoon(ms, force) {
    clearTimeout(HU_BR.t);
    HU_BR.t = setTimeout(function () { huBrNow(force); }, ms == null ? 500 : ms);
  }
  function huBrNow(force) {
    if (!huEl('huCalcBody')) { return; }
    var p = huBrParams(), sig = JSON.stringify(p);
    if (!p.keyword && !p.item_id && !huStr(p.their) && !huStr(p.cost)) { HU_BR.seq++; HU_BR.d = null; HU_BR.err = ''; HU_BR.psig = ''; clearTimeout(HU_BR.poll); huBrRender(); return; }
    if (!force && sig === HU_BR.psig && HU_BR.d) { return; }
    var seq = ++HU_BR.seq; HU_BR.psig = sig; HU_BR.at = Date.now();
    api('huntBrief', p).then(function (d) {
      if (seq !== HU_BR.seq) { return; }
      HU_BR.d = d; HU_BR.err = ''; huBrRender();
      /* what is still on its way (Terapeak, the purchase history) is looked for by itself, for 5 minutes: every 2 s in the
         first 45 s (26 Dec, owner: "all the data on the table inside 25 to 30 seconds"), every 6 s after that. The
         photograph of the history page is not waited for: the page counts the same figures itself. */
      clearTimeout(HU_BR.poll);
      var want = (!d.tp && d.keyword) || (d.item_id && !d.hist && !d.hist_err);
      if (want && Date.now() < HU_BR.until) { HU_BR.poll = setTimeout(function () { if (huEl('huCalcBody')) { huBrNow(true); } }, document.hidden ? 20000 : Date.now() < (HU_BR.fast || 0) ? 2000 : 6000); }
    }).catch(function (e) { if (seq === HU_BR.seq) { HU_BR.err = (e && e.message) || 'no answer'; huBrRender(); } });
  }
  function huBrReset() { HU_BR.ctx = {}; HU_BR.d = null; HU_BR.err = ''; HU_BR.psig = ''; HU_BR.sig = ''; HU_BR.col = ''; HU_BR.shipSet = ''; HU_BR.seq++; clearTimeout(HU_BR.poll); var sh = huEl('huTheirShip'); if (sh) { sh.value = ''; } huBrRender(); }

  /* ---- section: the market charts (Terapeak) with what each period says ---- */
  var HB_PERIODS = [['r30', '30 days'], ['r60', '60 days'], ['r90', '90 days'], ['r365', '12 months'], ['r730', '2 years']];
  function hbMarketPlot(d) {
    var tp = d.tp, per = HU_BR.period, cut = tp.cut || {}, life = d.life || {}, x = [], xl = [], xt = [], q = [], av = [], pr = [], ly = [], fc = [], flo = [], fhi = [], near = life.est === 'recent' ? life.near : null, i, j, s, c, from, bands = [], unit, series, pk = -1;
    var daily = per === 'r30' || per === 'r60' || per === 'r90';
    if (daily) {
      s = tp.s90; c = cut.d; if (!s || !c) { return ''; }
      from = per === 'r90' ? c[0] : Math.max(c[0], c[1] - (per === 'r30' ? 29 : 59));
      for (i = from; i <= c[1]; i++) {
        x.push(hbDay(s.t0, i)); xl.push(hbDay(s.t0, i, 1)); q.push(Number(s.q[i]) || 0);
        pr.push(s.q[i] > 0 && s.a && s.a[i] != null ? Number(s.a[i]) : null);
        if (i - 6 >= c[0]) { var t = 0; for (j = i - 6; j <= i; j++) { t += Number(s.q[j]) || 0; } av.push(t / 7); } else { av.push(null); }
      }
      for (i = x.length - 1; i >= 0; i -= (per === 'r30' ? 7 : 14)) { xt.push(i); }
      unit = 'Sold a day';
      series = [{ name: 'Sold that day', kind: 'bar', c: 's1', soft: 1, v: q }, { name: '7-day average', kind: 'line', c: 's1', v: av }];
    } else {
      s = tp.s730; c = cut.w; if (!s || !c) { return ''; }
      from = per === 'r365' ? Math.max(c[0], c[1] - 51) : c[0];
      var num = function (k) { return k >= c[0] && k <= c[1] ? (Number(s.q[k]) || 0) : null; };
      for (i = from; i <= c[1]; i++) {
        x.push(hbDay(s.t0, i * 7, 3)); xl.push('Week of ' + hbDay(s.t0, i * 7, 2)); q.push(num(i));
        pr.push(s.q[i] > 0 && s.a && s.a[i] != null ? Number(s.a[i]) : null); ly.push(num(i - 52)); fc.push(null); flo.push(null); fhi.push(null);
      }
      var nAct = x.length;
      if (life.next && life.next.length) {
        fc[nAct - 1] = q[nAct - 1];
        for (j = 0; j < life.next.length; j++) { x.push(hbDay(s.t0, (c[1] + 1 + j) * 7, 3)); xl.push('Week of ' + hbDay(s.t0, (c[1] + 1 + j) * 7, 2) + ' (estimate)'); q.push(null); pr.push(null); ly.push(num(c[1] + 1 + j - 52)); fc.push(Number(life.next[j]) || 0); flo.push(near ? near.lo_wk : null); fhi.push(near ? near.hi_wk : null); }
        bands.push({ i0: nAct, i1: x.length - 1, label: near ? 'rough estimate' : 'estimate' });
      }
      for (i = 0; i < x.length; i += (per === 'r365' ? 9 : 14)) { xt.push(i); }
      unit = 'Sold a week';
      series = [{ name: 'Sold that week', kind: 'area', c: 's1', v: q }];
      /* the marked best week is the best of what is drawn as "sold", never an estimate */
      if (ly.some(function (v) { return v != null; })) { series.push({ name: 'Same week a year earlier', kind: 'dash', c: 'mute', v: ly }); }
      if (near) { series.push({ name: 'Likely range', kind: 'range', c: 's1', v: fhi, lo: flo }); }
      if (bands.length) { series.push({ name: near ? 'Rough estimate, next 14 weeks' : 'Estimate, next 14 weeks', kind: 'dash', c: 's1', v: fc }); }
    }
    for (i = 0; i < q.length; i++) { if (q[i] != null && (pk < 0 || q[i] > q[pk])) { pk = i; } }
    var prices = pr.filter(function (v) { return v != null; }), pmn = prices.length ? Math.min.apply(null, prices) : 0, pmx = prices.length ? Math.max.apply(null, prices) : 0;
    var refs = (d.their > 0 && prices.length && d.their >= pmn * 0.6 && d.their <= pmx * 1.6) ? [{ y: d.their, label: 'the prime listing ' + hbM(d.their) }] : [];
    return hbPlot('mkt', { x: x, xl: xl, xt: xt, xname: daily ? 'Day' : 'Week', bands: bands, label: 'Terapeak, ' + unit.toLowerCase() + ' and the average sold price',
      note: daily ? 'Whole days only: today so far is left out.' : 'Whole weeks only: the running week is left out.' + (near ? ' This product has no last year to go by (' + life.age_weeks + ' weeks of sales), so the line carries on the pace of its last 4 weeks. It is rough: on past sales about half of such products ended inside the shaded range, the rest under or over it.' : !bands.length && life.est_why ? ' No estimate is drawn: ' + life.est_why + '.' : bands.length ? ' The estimate is what the same 14 weeks sold a year ago, at this year\u2019s level (' + (life.factor != null ? life.factor + ' times last year' : 'scaled') + ').' : ''),
      panels: [{ title: unit, h: 150, zero: true, fmt: hbTickN, vf: hbN, series: series, marks: pk >= 0 ? [{ i: pk, v: q[pk], text: (daily ? 'best day ' : 'best week ') + hbN(q[pk]) }] : [] },
        { title: 'Average sold price', h: 78, zero: false, fmt: hbTickM, vf: hbM, series: [{ name: 'Average sold price', kind: 'line', c: 's2', v: pr }], refs: refs }] });
  }
  /* 30 Dec 2026 (owner: "one box, crisper, simpler language"): what the period on screen says, what all five say together, and
     what to do, in short words side by side; every figure in full opens under it. A brief from before that day has no short words: its own are shown */
  function hbSays(f, con, name) {
    if (!f.length && !con.principle) { return ''; }
    var li = function (it) { return '<div class="hb-say-r">' + hbTone(it.tone) + '<span>' + esc(it.k) + '</span><b>' + esc(it.s || it.v) + '</b></div>'; };
    var say = (con.say || []).length ? con.say : (con.conclude || []).map(function (x) { return { k: '', s: x, tone: '' }; });
    var full = f.map(function (it) { return it.k + ': ' + it.v; }).concat(con.conclude || []).concat(con.principle ? [con.principle] : []);
    return '<div class="hb-say">' + (f.length ? '<div><div class="hb-find-h">' + esc(name) + '</div>' + f.map(li).join('') + '</div>' : '') +
      (say.length ? '<div><div class="hb-find-h">The whole picture</div>' + say.map(li).join('') + '</div>' : '') +
      (con.principle ? '<div class="hb-say-do"><span>What to do</span><b>' + esc(con.todo || con.principle) + '</b></div>' : '') + '</div>' + hbHow('how-say', 'The figures in full', full);
  }
  function hbMarket(d) {
    var tp = d.tp, per = HU_BR.period, r = tp[per] || {}, f = (d.find && d.find[per]) || [], tiles = '';
    var boxes = HB_PERIODS.map(function (p) { return '<button type="button" class="hb-box' + (p[0] === per ? ' on' : '') + '" data-hb-per="' + p[0] + '">' + p[1] + '</button>'; }).join('');
    tiles += hbTile('Sold', hbN(r.sold), r.derived ? 'added up from the daily / weekly series' : '');
    if (r.avg != null) { tiles += hbTile('Average sold price', hbM(r.avg)); }
    if (r.str != null) { tiles += hbTile('Sell-through', Number(r.str).toFixed(1) + '%', 'of the listings sold'); }
    if (r.sellers != null) { tiles += hbTile('Sellers', hbN(r.sellers), r.sold && r.sellers ? (r.sold / r.sellers).toFixed(1) + ' sales each' : ''); }
    if (r.free_ship != null) { tiles += hbTile('Free postage', Math.round(r.free_ship) + '%', 'of the sales'); }
    /* ... or without a period's totals */
    if (!tp[per]) { tiles = '<div class="hu-hint" style="margin-top:0">Terapeak did not give this period\u2019s totals with this read. The next Auto-fill on this listing asks Terapeak again.</div>'; }
    var con = d.find || {};
    /* a read can arrive without one of its two series (Terapeak did not give it that time): say so instead of an empty space */
    var plot = hbMarketPlot(d) || '<div class="hu-hint" style="margin-top:0">Terapeak did not give the ' + (per === 'r365' || per === 'r730' ? 'week-by-week' : 'day-by-day') + ' figures with this read, so this period has no chart. The totals above stand; the next Auto-fill on this listing asks Terapeak again.</div>';
    return '<div class="hb-sec"><h4>The market <span>Terapeak \u00b7 \u201c' + esc(tp.keyword || d.keyword) + '\u201d \u00b7 eBay UK' + (tp.at ? ' \u00b7 read ' + esc(hbWhen(tp.at)) : '') + '</span>' + hbLink(r.url, 'Open in Terapeak') + '</h4>' +
      '<div class="hb-boxes">' + boxes + '</div><div class="hb-tiles">' + tiles + '</div>' + plot +
      hbSays(f, con, (HB_PERIODS.filter(function (p) { return p[0] === per; })[0] || [])[1] || '') +
      hbHow('how-mkt', 'How the charts are read', ['30, 60 and 90 days come from Terapeak\u2019s daily series; 12 months and 2 years from its weekly series. Part-days and part-weeks are left out.',
        'Up or down means a change of 10% or more; a price moving under 5% is \u201cholding\u201d.',
        'A season = the best 14 weeks in a row hold 43% or more of the year\u2019s sales (some lift from 33%; an even year would be 27%).',
        'The estimate for the next 14 weeks = what those weeks sold a year ago, times this year\u2019s level against last year\u2019s (kept between half and double).',
        'A product with under 66 weeks of sales has no last year to copy: its line carries on the pace of its last 4 weeks, inside a shaded range from 0.6 to 2.5 times that pace, where about half of such products ended when tried on past sales (1 January 2027). It is not used for the two answers. Under 14 weeks of sales nothing is drawn.',
        'The grey dashed line on the 12-month and 2-year charts is the same week one year earlier; the shaded end is the estimate.']) + '</div>';
  }

  /* ---- section: the prime listing's own sales history (eBay's purchase-history page + the Demand Insights panel) ---- */
  function hbHistory(d) {
    var h = d.hist, pn = d.panel, sh = d.shot || {}, tpp = d.tp_prime, body = '';
    if (!d.item_id) { return ''; }
    /* 26 Dec (owner: "bring the Demand picture the way you brought Terapeak's: grab it into our own system and compose it"):
       the same data the Demand Insights panel shows, counted here from eBay's own purchase rows that arrive in the same read
       as Terapeak, and laid out in the panel's own order (headline figures, exact sales, performance, trends) */
    var head = '<h4>Demand Insights <span>the prime listing\u2019s own sales \u00b7 eBay\u2019s purchase history of item ' + esc(d.item_id) + (h && h.at ? ' \u00b7 read ' + esc(hbWhen(new Date(h.at).toISOString())) : '') + '</span>' + hbLink('https://www.ebay.co.uk/bin/purchaseHistory?item=' + d.item_id, 'Open the page on eBay') + '</h4>';
    if (!h) {
      body = '<div class="hu-hint" style="margin-top:0">' + (d.hist_err ? 'eBay\u2019s purchase history could not be read: ' + esc(d.hist_err) + '.' : 'Being read in the Terapeak Chrome, together with Terapeak. It lands here by itself.') + '</div>' +
        (tpp ? '<div class="hb-tiles">' + hbTile('Sold in 30 days', hbN(tpp.sold), 'Terapeak\u2019s own count' + (tpp.rank ? ' \u00b7 number ' + tpp.rank + ' of the keyword' : '')) + '</div>' : '');
      return '<div class="hb-sec">' + head + body + '</div>';
    }
    var win = (h.win || []).map(function (w) { return hbTile(w.d === 1 ? 'Last 24 hours' : 'Last ' + w.d + ' days', hbN(w.units) + (w.full ? '' : '+') + ' sold', hbN(w.orders) + (w.full ? '' : '+') + (w.orders === 1 ? ' order' : ' orders')); }).join('');
    var t = h.trend || {}, tone = t.read === 'rising' ? 'up' : t.read === 'falling' ? 'down' : 'flat';
    var word = !t.read || t.read === 'thin' ? 'Too few sales to tell a direction' : t.read === 'rising' ? 'Rising demand' : t.read === 'falling' ? 'Falling demand' : 'Steady demand';
    var w30 = (h.win || []).filter(function (w) { return w.d === 30; })[0];
    var span = 'over the ' + (h.rolling ? Number(h.covered).toFixed(1) + ' days the list covers' : '90 days eBay keeps');
    var top = hbTile('Sold in 30 days', w30 ? hbN(w30.units) + (w30.full ? '' : '+') : '\u2014', w30 ? hbN(w30.orders) + (w30.full ? '' : '+') + (w30.orders === 1 ? ' order' : ' orders') + (h.rolling && h.est30 ? ' \u00b7 about ' + hbN(h.est30) + ' at this pace' : '') : '') +
      hbTile('Average daily sales', h.per_day == null ? '\u2014' : Number(h.per_day).toFixed(2), span) +
      hbTile('Since the last sale', h.since_h == null ? '\u2014' : h.since_h < 48 ? h.since_h + ' hours' : Math.round(h.since_h / 24) + ' days') +
      (h.price && h.price.n ? hbTile('Price swing', Number(h.price.vol).toFixed(1) + '%', 'spread of the prices paid') : '');
    var perf = hbTile('Sales a week', h.per_week == null ? '\u2014' : Number(h.per_week).toFixed(1), span) + hbTile('Sales a month', h.per_month == null ? '\u2014' : Number(h.per_month).toFixed(1)) +
      hbTile(h.rolling ? 'On the list' : 'Total on record', hbN(h.total_units) + ' sold', hbN(h.total_orders) + ' orders' + (h.listed_days ? (h.rolling ? ' \u00b7 reaching back ' : ' \u00b7 first sale ') + hbN(h.listed_days) + ' days' + (h.rolling ? '' : ' ago') : '')) +
      (h.offers && h.offers.accepted ? hbTile('Sold by offer', hbN(h.offers.units), hbN(h.offers.accepted) + ' offers accepted, price not published') : '') +
      (h.price && h.price.n ? hbTile('Average price paid', hbM(h.price.avg), 'median ' + hbM(h.price.median)) + hbTile('Price range', hbM(h.price.min) + ' to ' + hbM(h.price.max)) : '') +
      (tpp ? hbTile('Terapeak, 30 days', hbN(tpp.sold), 'its own count' + (tpp.rank ? ' \u00b7 number ' + tpp.rank + ' of the keyword' : '')) : '');
    var plot = '';
    if (h.daily && h.daily.q && h.daily.q.length > 1) {
      var x = [], xl = [], xt = [], av = [], i, j, n = h.daily.q.length, wk = n >= 14;
      var pp = (h.daily.p || []).map(function (v) { return v == null ? null : Number(v); });
      for (i = 0; i < n; i++) {
        x.push(hbDay(h.daily.t0, i)); xl.push(hbDay(h.daily.t0, i, 1));
        if (wk && i >= 6) { var s7 = 0; for (j = i - 6; j <= i; j++) { s7 += Number(h.daily.q[j]) || 0; } av.push(s7 / 7); } else { av.push(null); }
      }
      for (i = n - 1; i >= 0; i -= Math.max(1, Math.round(n / 7))) { xt.push(i); }
      var ser = [{ name: 'Sold that day', kind: 'bar', c: 's1', soft: wk ? 1 : 0, v: h.daily.q }];
      if (wk) { ser.push({ name: '7-day average', kind: 'line', c: 's1', v: av }); }
      var panels = [{ title: 'Sold each day (UK days)', h: 110, zero: true, fmt: hbTickN, vf: hbN, series: ser }];
      if (pp.filter(function (v) { return v != null; }).length >= 3) { panels.push({ title: 'Price paid each day', h: 70, zero: false, fmt: hbTickM, vf: hbM, series: [{ name: 'Average price paid that day', kind: 'line', c: 's2', v: pp }] }); }
      plot = hbPlot('hist', { x: x, xl: xl, xt: xt, xname: 'Day (UK)', label: 'Units the prime listing sold each day' + (panels.length > 1 ? ' and the price its buyers paid' : ''), panels: panels });
    }
    var vars = (h.vars || []).length ? '<div class="hb-find"><div class="hb-find-h">Best-selling options' + (h.var_n ? ' (of ' + h.var_n + ')' : '') + '</div>' + (function () {
      var mx = Math.max.apply(null, h.vars.map(function (v) { return v.units; })) || 1;
      return h.vars.map(function (v) { return '<div class="hb-hbar"><span>' + esc(v.name) + '</span><i><u style="width:' + Math.max(3, Math.round(v.units / mx * 100)) + '%"></u></i><b>' + hbN(v.units) + '</b></div>'; }).join('');
    })() + '</div>' : '';
    var note = h.rolling ? '<div class="hb-find"><div>' + hbTone('') + 'eBay lists only this listing\u2019s latest ' + hbN(h.orders) + ' purchases; they reach back ' + Number(h.covered).toFixed(1) + ' days. A figure with a + is \u201cat least\u201d; at this pace it sells about <b>' + hbN(h.est30) + '</b> a month.</div></div>' : '';
    var trend = '<div class="hb-di">' + hbTone(tone) + '<b>' + esc(word) + '</b><span>' + (t.read && t.read !== 'thin' ? 'Its last ' + t.days + ' days sold ' + hbN(t.now) + ' against ' + hbN(t.before) + ' in the ' + t.days + ' before' + (t.pct != null ? ' (' + hbP(t.pct, true) + ')' : '') + '.' : 'Under 6 sales in the days the list covers.') + '</span></div>';
    var ext = pn ? '<div class="hb-ext"><b>The extension\u2019s own panel (Demand Insights)</b><span>score ' + esc(String(pn.score == null ? '\u2014' : pn.score)) + ' / 100' + (pn.status ? ' \u00b7 ' + esc(pn.status) : '') + '</span>' +
      '<details class="hb-how" data-keep="ext-kpi"><summary>Its figures, as it shows them</summary><div class="hb-kpi">' + (pn.kpi || []).map(function (k) { return '<div><span>' + esc(k[0]) + '</span><b>' + esc(k[1]) + '</b>' + (k[2] ? '<em>' + esc(k[2]) + '</em>' : '') + '</div>'; }).join('') + '</div></details></div>' : '';
    var pics = (sh.panel || sh.page) ? '<div class="hb-shot">' + (sh.panel ? '<a href="' + esc(sh.panel) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(sh.panel) + '" alt="The Demand Insights panel as it stood on the page" loading="lazy"></a>' : '') +
      '<div class="hu-src" style="margin-top:6px"><span class="hu-src-k">Pictures' + (sh.at ? ' \u00b7 taken ' + esc(hbWhen(sh.at)) : '') + '</span>' + hbLink(sh.panel, 'Demand Insights panel') + hbLink(sh.page, 'The whole page') + '</div>' +
      (sh.page ? '<details class="hb-how" data-keep="shot-page"><summary>Show the whole page here</summary><a href="' + esc(sh.page) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(sh.page) + '" alt="The purchase-history page as it stood" loading="lazy"></a></details>' : '') + '</div>'
      : '';
    return '<div class="hb-sec">' + head + (h.title ? '<div class="hu-hint" style="margin:0 0 6px">' + esc(h.title) + (h.bin ? ' \u00b7 ' + esc(h.bin) : '') + (h.avail ? ' \u00b7 ' + esc(h.avail) : '') + '</div>' : '') +
      trend + '<div class="hb-tiles">' + top + '</div>' +
      '<div class="hb-find-h hb-gh">Exact sales</div><div class="hb-tiles">' + win + '</div>' + note +
      '<div class="hb-find-h hb-gh">Performance</div><div class="hb-tiles">' + perf + '</div>' +
      (plot ? '<div class="hb-find-h hb-gh">Trends</div>' + plot : '') + vars + ext + pics +
      hbHow('how-hist', 'Where these figures come from', ['This is the data the Demand Insights panel shows, counted by the portal itself in the same read as Terapeak: no second page has to be opened for it.',
        'Every figure is counted from eBay\u2019s own purchase list of the listing (the page the \u201chistory\u201d link opens): each row is a sale with its time, quantity and price.',
        'Rising or falling: the newer half of the days the list covers against the older half (45 days each at most). 15% or more up is rising, 15% or more down is falling, under 6 sales is too few to tell.',
        'eBay keeps 90 days there, and for a fast seller only the latest hundred or so rows: a window the list does not fully cover is marked with a +.',
        pn ? 'The extension\u2019s panel counts the same rows; its score out of 100 is its own and is shown as it gives it.' : 'The Demand Insights extension in Chrome counts the same rows. Its score out of 100 is the extension\u2019s own sum and is not copied here.']) + '</div>';
  }

  /* ---- section: life cycle, crowding, room above the market, and what it could sell ---- */
  function hbLifeCurve(pos, stage) {
    var W = 360, H = 150, L = 8, R = 8, T = 18, B = 26, f = function (x) { var u = Math.sin(Math.PI * Math.pow(Math.min(1, x * 0.94), 0.82)); return 0.06 + 0.94 * Math.pow(Math.max(0, u), 1.35); };
    var X = function (x) { return L + x * (W - L - R); }, Y = function (x) { return T + (1 - f(x)) * (H - T - B); }, d = '', i, zones = [[0, 0.2, 'Introduction', 'introduction'], [0.2, 0.44, 'Growth', 'growth'], [0.44, 0.8, 'Maturity', 'maturity'], [0.8, 1, 'Decline', 'decline']];
    for (i = 0; i <= 60; i++) { d += (i ? 'L' : 'M') + X(i / 60).toFixed(1) + ' ' + Y(i / 60).toFixed(1); }
    var z = zones.map(function (zn, k) {
      var on = zn[3] === stage;
      return (on ? '<rect x="' + X(zn[0]).toFixed(1) + '" y="' + T + '" width="' + (X(zn[1]) - X(zn[0])).toFixed(1) + '" height="' + (H - T - B) + '" style="fill:var(--hb-s1);opacity:.1"/>' : '') +
        (k ? '<line class="hb-g" x1="' + X(zn[0]).toFixed(1) + '" x2="' + X(zn[0]).toFixed(1) + '" y1="' + T + '" y2="' + (H - B) + '"/>' : '') +
        '<text class="hb-ax" x="' + X((zn[0] + zn[1]) / 2).toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle"' + (on ? ' style="fill:var(--text);font-weight:800"' : '') + '>' + zn[2] + '</text>';
    }).join('');
    var mk = pos == null ? '' : '<circle cx="' + X(pos).toFixed(1) + '" cy="' + Y(pos).toFixed(1) + '" r="5" style="fill:var(--hb-s1);stroke:var(--bg1);stroke-width:2"/><text class="hb-ax" x="' + X(pos).toFixed(1) + '" y="' + (Y(pos) - 10).toFixed(1) + '" text-anchor="' + (pos > 0.75 ? 'end' : pos < 0.25 ? 'start' : 'middle') + '" style="fill:var(--text);font-weight:800">this keyword</text>';
    return '<svg class="hb-fig" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Product life cycle: ' + esc(stage || 'not read') + '"><line class="hb-g" x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '"/>' + z +
      '<path d="' + d + '" fill="none" style="stroke:var(--text-3);stroke-width:2" stroke-linecap="round"/>' + mk + '</svg>';
  }
  /* demand against crowding: where the keyword stands on the two things that decide whether a newcomer can grow in it */
  function hbMap(d) {
    var life = d.life || {}, sat = d.sat || {};
    if (life.outlook == null || sat.crowd == null) { return ''; }
    var W = 380, H = 200, L = 60, R = 10, T = 10, B = 30, pw = W - L - R, ph = H - T - B, px = L + Math.max(0, Math.min(1, sat.crowd)) * pw, oy = Math.max(0.4, Math.min(1.6, life.outlook)), py = T + (1.6 - oy) / 1.2 * ph, mid = T + (1.6 - 0.9) / 1.2 * ph, cx = L + 0.5 * pw;
    /* a corner's two lines sit at the outer edge of their quarter, and move to its inner edge when the dot is on them */
    var q = function (left, upper, t1, t2) {
      var x = left ? L + 6 : W - R - 6, y0 = upper ? T : mid, y1 = upper ? mid : H - B, y = upper ? y0 + 14 : y1 - 18;
      var mine = (left ? px < cx : px >= cx) && (upper ? py < mid : py >= mid);
      if (mine && Math.abs(py - (y + 4)) < 24) { y = upper ? y1 - 18 : y0 + 14; }
      return '<text class="hb-ax" x="' + x + '" y="' + y.toFixed(1) + '" text-anchor="' + (left ? 'start' : 'end') + '" style="fill:var(--text-2)">' + t1 + '</text><text class="hb-ax" x="' + x + '" y="' + (y + 12).toFixed(1) + '" text-anchor="' + (left ? 'start' : 'end') + '" style="font-weight:500">' + t2 + '</text>';
    };
    return '<svg class="hb-fig" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Demand over the next 14 weeks against how crowded the keyword is"><rect x="' + L + '" y="' + T + '" width="' + pw + '" height="' + ph + '" fill="none" class="hb-g"/>' +
      '<line class="hb-g" x1="' + cx + '" x2="' + cx + '" y1="' + T + '" y2="' + (H - B) + '"/><line class="hb-g" x1="' + L + '" x2="' + (W - R) + '" y1="' + mid.toFixed(1) + '" y2="' + mid.toFixed(1) + '"/>' +
      q(true, true, 'Holds, room to enter', 'build on it') + q(false, true, 'Holds, crowded', 'needs an edge') + q(true, false, 'Eases, room to enter', 'a short run') + q(false, false, 'Eases, crowded', 'leave it') +
      '<text class="hb-ax" x="' + (L - 5) + '" y="' + (mid + 3.5).toFixed(1) + '" text-anchor="end">90%</text><text class="hb-ax" x="' + (L - 5) + '" y="' + (T + 9) + '" text-anchor="end">160%</text><text class="hb-ax" x="' + (L - 5) + '" y="' + (H - B) + '" text-anchor="end">40%</text>' +
      '<text class="hb-ax" x="' + (L + pw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">open \u2190 how crowded \u2192 saturated</text>' +
      '<text class="hb-ax" transform="translate(11 ' + (T + ph / 2) + ') rotate(-90)" text-anchor="middle">next 14 weeks vs the last 14</text>' +
      '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="6" style="fill:var(--hb-s1);stroke:var(--bg1);stroke-width:2"><title>next 14 weeks at ' + hbP(life.outlook) + ' of the last 14; crowding ' + hbP(sat.crowd) + '</title></circle>' +
      '<text class="hb-ax" x="' + (px + (px > W - 110 ? -10 : 10)).toFixed(1) + '" y="' + (py + 4).toFixed(1) + '"' + (px > W - 110 ? ' text-anchor="end"' : '') + ' style="fill:var(--text);font-weight:800">this keyword \u00b7 ' + hbP(life.outlook) + '</text></svg>';
  }
  function hbLadder(d) {
    var room = d.room; if (!room || !room.ladder || !room.ladder.length) { return ''; }
    /* £1 steps counted from THEIR price, so their price and their price + £2 are the edges of bars; far tails fold into the end bars */
    var lad = room.ladder, their = room.their, kOf = function (p) { return Math.floor(p - their + 1e-6); }, k0 = kOf(lad[0][0]), k1 = kOf(lad[lad.length - 1][0]);
    var lo = Math.max(k0, -18), hi = Math.min(k1, lo + 35), nb = hi - lo + 1, bins = [], x = [], xl = [], xt = [], i, up = room.p2 - their;
    for (i = 0; i < nb; i++) {
      var st = their + lo + i;
      bins.push(0); x.push('\u00a3' + st.toFixed(2));
      xl.push(i === 0 && k0 < lo ? 'under ' + hbM(st + 1) : i === nb - 1 && k1 > hi ? hbM(st) + ' or more' : hbM(st) + ' to ' + hbM(st + 0.99));
      if (i % Math.max(1, Math.ceil(nb / 9)) === 0) { xt.push(i); }
    }
    lad.forEach(function (r) { bins[Math.min(nb - 1, Math.max(0, kOf(r[0]) - lo))] += r[1]; });
    return hbPlot('lad', { x: x, xl: xl, xt: xt, xname: 'Price the buyer paid', label: 'Units the 50 best-selling listings sold in 30 days, by the price the buyer paid',
      note: 'Each bar: the units of the keyword\u2019s 50 best-selling listings whose buyers paid a price in that \u00a31 step (sold price plus postage). Blue = sold at ' + hbM(room.p2) + ' or more.',
      panels: [{ title: 'Units sold in 30 days, by price paid', h: 120, zero: true, fmt: hbTickN, vf: hbN, series: [{ name: 'Units sold at this price', kind: 'bar', c: 's1', v: bins, hl: function (k) { return lo + k >= up - 0.005; } }],
        vrefs: [{ at: -lo, label: 'their ' + hbM(their), left: true }, { at: -lo + up, label: '+ \u00a3' + (Math.round(up * 100) / 100) + ' = ' + hbM(room.p2) }] }] });
  }
  function hbLife(d) {
    var life = d.life, sat = d.sat, room = d.room, pot = d.potential, se = life && life.season, facts = [], comp = [], rm = [];
    if (!life) { return ''; }
    var stageName = life.stage ? life.stage.charAt(0).toUpperCase() + life.stage.slice(1) : '\u2014';
    facts.push([life.yoy14 == null ? '' : life.yoy14 >= 0.05 ? 'up' : life.yoy14 <= -0.05 ? 'down' : 'flat', 'Stage', stageName + (life.tilt ? ', ' + life.tilt : '') + (life.yoy14 != null ? ': ' + hbP(life.yoy14, true) + ' on the same 14 weeks a year earlier' : '') + (life.basis && life.yoy14 == null ? ' (' + life.basis + ')' : '')]);
    if (life.yoy_all != null) { facts.push([life.yoy_all >= 0.05 ? 'up' : life.yoy_all <= -0.05 ? 'down' : 'flat', 'The year', hbN(life.year_now) + ' sold over the latest ' + life.pairs + ' weeks against ' + hbN(life.year_then) + ' the year before (' + hbP(life.yoy_all, true) + ')']); }
    if (se) { facts.push(['', 'Season', se.kind === 'none' ? 'none: it sells all year round' : (se.kind === 'strong' ? 'seasonal: ' : 'a seasonal lift: ') + hbP(se.share) + ' of the year sells between ' + se.from + ' and ' + se.to + (se.in_now ? ' (we are inside it now)' : '') + (se.list_by ? '; for next season be live by ' + se.list_by : '')]); }
    if (life.outlook != null) { facts.push([life.outlook >= 0.9 ? (life.outlook >= 1.1 ? 'up' : 'flat') : 'down', 'Next 14 weeks', 'about ' + hbN(life.forecast14) + ' sales in the market against ' + hbN(life.l14) + ' in the last 14 (' + hbP(life.outlook - 1, true) + ')']); }
    else if (life.near) { facts.push(['', 'Next 14 weeks', 'rough: ' + hbN(life.near.lo) + ' to ' + hbN(life.near.hi) + ' sales in the market at the pace of its last 4 weeks; no last year to go by']); }
    else if (life.est_why) { facts.push(['', 'Next 14 weeks', 'no estimate: ' + life.est_why]); }
    if (life.price_yoy != null) { facts.push([life.price_yoy >= 0.05 ? 'up' : life.price_yoy <= -0.05 ? 'down' : 'flat', 'Price', hbM(life.price_then) + ' a year ago, ' + hbM(life.price_now) + ' now (' + hbP(life.price_yoy, true) + ')']); }
    if (sat) {
      comp.push(['', 'Crowding', (sat.level ? sat.level.charAt(0).toUpperCase() + sat.level.slice(1) : '\u2014') + ' (' + sat.points + ' of ' + sat.of + ' points)']);
      if (sat.per_seller != null) { comp.push(['', 'Per seller', hbN(sat.sellers) + ' sellers, ' + sat.per_seller + ' sales each a month']); }
      if (sat.str != null) { comp.push(['', 'Sell-through', Number(sat.str).toFixed(1) + '% of the listings sold']); }
      if (sat.top5 != null) { comp.push(['', 'Who holds it', 'the 5 best listings hold ' + hbP(sat.top5) + (sat.top50 != null ? ', the 50 best ' + hbP(sat.top50) : '')]); }
      if (sat.need_top50 != null) { comp.push(['', 'To be seen', hbN(sat.need_top50) + ' sales a month puts a listing among the 50 best' + (sat.need_top10 != null ? ', ' + hbN(sat.need_top10) + ' among the 10 best' : '')]); }
      if (sat.listings) { comp.push(['', 'Listings', hbN(sat.listings) + ' on the keyword, ' + sat.per_listing + ' sales a listing a month']); }
    }
    if (room) {
      rm.push([room.level === 'room' ? 'up' : room.level === 'some' ? 'flat' : 'down', 'Room above the market', (room.level === 'room' ? 'Yes' : room.level === 'some' ? 'Some' : 'Tight') + ': ' + hbP(room.at2) + ' of the best sellers\u2019 units sold at ' + hbM(room.p2) + ' or more, ' + hbP(room.at3) + ' at ' + hbM(room.p3) + ' or more']);
      rm.push(['', 'Where their price sits', hbM(room.their) + ' is dearer than ' + hbP(1 - room.at0) + ' of those units; half of them sold at ' + hbM(room.median) + ' or less']);
    }
    var list = function (a) { return a.map(function (f) { return '<div>' + hbTone(f[0]) + '<b>' + esc(f[1]) + '.</b> ' + esc(f[2]) + '</div>'; }).join(''); };
    var potT = pot ? '<div class="hb-find-h" style="margin-top:10px">What a listing could sell over the next 14 weeks, at its present share</div><div class="hb-tiles">' +
      (pot.avg_seller != null ? hbTile('An average seller', hbN(pot.avg_seller)) : '') + (pot.top50 != null ? hbTile('Number 50 of the keyword', hbN(pot.top50)) : '') + (pot.top10 != null ? hbTile('Number 10 of the keyword', hbN(pot.top10)) : '') + (pot.prime != null ? hbTile('The prime listing', hbN(pot.prime), d.tp_prime ? 'at its share of the last 30 days' : 'at its present pace') : '') + '</div>' : '';
    return '<div class="hb-sec"><h4>Life cycle, competition and room <span>is it a basis for growth over the next 2 to 3 months, and can we sell above the market?</span></h4>' +
      '<div class="hb-two"><div><div class="hb-find-h">Product life cycle</div>' + hbLifeCurve(life.pos, life.stage) + '<div class="hb-find">' + list(facts) + '</div></div>' +
      '<div><div class="hb-find-h">Demand against crowding</div>' + (hbMap(d) || '<div class="hu-hint">' + (d.tp && !d.tp.r30 ? 'Terapeak did not give the 30-day totals with this read, so the map cannot be drawn. The next Auto-fill on this listing asks Terapeak again.' : life.outlook == null && life.est !== 'year' ? 'This map sets the next 14 weeks against last year\u2019s. This product has ' + life.age_weeks + ' weeks of sales, so it has no last year yet.' : 'Not enough read yet.') + '</div>') + '<div class="hb-find">' + list(comp) + '</div></div></div>' +
      (room ? '<div class="hb-find-h" style="margin-top:12px">Room above the market</div>' + hbLadder(d) + '<div class="hb-find">' + list(rm) + '</div>' : '<div class="hu-hint">Room above the market needs the prime competitor\u2019s price.</div>') + potT +
      hbHow('how-life', 'The criteria behind this section', ['Life cycle: growth = the last 14 weeks 20% or more above the same weeks a year earlier (and the year not down); decline = 35% or more below, or 20% below with the year down too; maturity = between. Under 28 weeks of sales = introduction; under 66 weeks = its last 14 weeks against the 14 before (25% either way), with no season or year-on-year figure, because it has no last year; its estimate is a rough one from its last 4 weeks and no answer uses it.',
        'Crowding: sales per seller (8+ / 3+), sell-through (35%+ / 15%+) and the share of the 5 best listings (25% or less / 50% or less), 2 points each: 80% of the points = open, 50% = contested, 20% = crowded, less = saturated.',
        'Room above the market: of the units the 50 best-selling listings sold in 30 days, the share whose buyers paid their price + \u00a33 or more. 30% or more = room; 30% at + \u00a32 = some; less = tight.',
        'Terapeak\u2019s 50 best listings are the keyword\u2019s market, which can hold other versions of the product than the identical one.',
        'What a listing could sell = the next 14 weeks\u2019 estimate times that listing\u2019s present share of the last 30 days. It is a proportion, not a promise.']) + '</div>';
  }

  /* ---- the top of the page: verdict + sections 2 to 4 ---- */
  function hbVerdict(d) {
    var v = d.verdict || { ans: 'wait', line: '', why: [] }, pay = v.pay || { ans: 'wait', line: '' }, labs = { yes: ['\u2713', 'YES'], care: ['!', 'WITH CARE'], no: ['\u2715', 'NO'], wait: ['\u2026', 'WAITING'] };
    var row = function (ans, q, line) { var lab = labs[ans] || labs.wait; return '<div class="hb-v-r ' + esc(ans) + '"><div class="hb-v-b"><i>' + lab[0] + '</i>' + lab[1] + '</div><div style="flex:1;min-width:0"><div class="hb-v-q">' + q + '</div><div class="hb-v-l">' + esc(line) + '</div></div></div>'; };
    return '<div class="hb-v">' + row(v.ans, 'Will it be a basis for growth for us over the next 2 to 3 months?', v.line) + row(pay.ans, 'Is there room to sell above the market price and stay profitable?', pay.line) +
      ((v.why || []).length ? '<div class="hb-why">' + v.why.map(function (w) { return '<div>' + hbTone(w.tone) + '<b>' + esc(w.k) + '.</b> ' + esc(w.v) + '</div>'; }).join('') + '</div>' : '') +
      hbHow('how-v', 'How the two answers are reached', ['Growth: the next 14 weeks against the last 14 (holds = 90% or more, eases = 60 to 90%, falls = under 60%) and the life-cycle stage. NO = demand falls, or a keyword in decline whose demand does not hold. YES = growing or mature, demand holds, keyword not saturated. Everything else: WITH CARE.',
        'Above the market: the best selling route inside our price band (their price + \u00a32 to + \u00a33) and how much of the best sellers\u2019 units already sell at that price. NO = no route reaches \u00a32. YES = a route pays \u00a33 and 30% or more of those units sell that high. WITH CARE = it pays only on paper, or is only an idea (\u00a32 to \u00a33).',
        'A product can pay today and still be nothing to build on: that is why the two answers stand apart.',
        'The criteria were built for this page at the owner\u2019s request (26 Dec 2026); they are listed in full on the All instructions page.']) + '</div>';
  }
  function huBrRender() {
    var top = huEl('huAfTp'), ways = huEl('huCalcBody'), d = HU_BR.d;
    var sm = HU_SUP && HU_SUP.main;
    var sig = JSON.stringify([d ? Object.assign({}, d, { at: '' }) : null, HU_BR.period, HU_BR.col, HU_BR.err || '', HU_BR.idle, sm ? [sm.pid, !!sm.other, sm.price] : 0, huStr((HU_AF || {}).note)]);
    if (sig === HU_BR.sig) { return; }
    HU_BR.sig = sig; HU_BR.plots = {};
    var keep = function (host) { var o = {}, l = host ? host.querySelectorAll('details[data-keep]') : [], i; for (i = 0; i < l.length; i++) { if (l[i].open) { o[l[i].getAttribute('data-keep')] = 1; } } return o; };
    var back = function (host, o) { var l = host.querySelectorAll('details[data-keep]'), i; for (i = 0; i < l.length; i++) { if (o[l[i].getAttribute('data-keep')]) { l[i].open = true; } } };
    if (top) {
      var k1 = keep(top);
      if (!d || (!d.tp && !d.hist && !d.keyword && !d.item_id)) { top.innerHTML = ''; top.style.display = 'none'; }
      else {
        top.style.display = ''; top.className = 'hu-tp hb';
        top.innerHTML = '<div class="hb-h">Decision brief <span>' + (d.keyword ? '\u201c' + esc(d.keyword) + '\u201d' : '') + (d.item_id ? ' \u00b7 item ' + esc(d.item_id) : '') + '</span></div>' + hbVerdict(d) +
          (d.tp ? hbMarket(d) : '<div class="hb-sec"><h4>The market</h4><div class="hu-hint" style="margin-top:0">Terapeak (30 days, 90 days, 2 years) is being read in the Terapeak Chrome. The charts and their findings land here by themselves.</div></div>') +
          hbHistory(d) + hbLife(d) + '<div class="hu-hint" style="margin-top:0">The ways to sell (CPC, General, sale event) are worked in block 8, above the Comment box.</div>';
        back(top, k1); hbWire(top);
        var pb = top.querySelectorAll('[data-hb-per]'), i;
        for (i = 0; i < pb.length; i++) { pb[i].onclick = function () { HU_BR.period = this.getAttribute('data-hb-per'); huBrRender(); }; }
      }
    }
    /* 28 Dec 2026: the decision graphs (view-aa-decisionGraphs.js) follow the ways to sell, as part of the same brief */
    if (ways) { var k2 = keep(ways), dgSig = d && d.dg ? JSON.stringify(d.dg) : ''; ways.innerHTML = hbWays(d) + (dgSig && window.DG ? window.DG.html(d.dg) : ''); back(ways, k2); hbWire(ways); hbWaysWire(ways); if (window.DG) { window.DG.wire(ways); } }
  }

  /* ---- section 5 (in the form, above the Comment box): the ways to sell ---- */
  function hbOk(c) { return c.ok === 'pays' ? '<span class="hb-ok pays"><i>\u2713</i>pays \u00a33</span>' : c.ok === 'idea' ? '<span class="hb-ok idea"><i>!</i>idea, \u00a32+</span>' : c.ok === 'low' ? '<span class="hb-ok low"><i>\u2715</i>under \u00a32</span>' : ''; }
  /* 28 Dec 2026, evening: an empty Source Price is named with its reason. On this page's own form, when Auto-fill
     refused Product Link 1 as a different product, the box says so and offers its price with one press (huUseMain);
     the brief drawn on another page (HB_PANE) keeps the plain line. */
  function hbNoCost() {
    var m = !HU_BR.pane && HU_SUP && HU_SUP.main, note = HU_BR.pane ? '' : huStr((HU_AF || {}).note), t = 'The prices below are ready; the profit waits for the Source Price.';
    if (m && m.other && m.price != null) {
      return '<div class="hb-prin"><b>No profit yet: the Source Price is empty</b>' + esc('Product Link 1 was read as a different product (\u201c' + huStr(m.title).slice(0, 70) + '\u201d): its title and its photos differ from the eBay listing, so its price was not taken.') +
        '<div class="hb-prin-p"><button type="button" class="hb-box" data-hb-usemain="1">Same product \u00b7 use \u00a3' + Number(m.price).toFixed(2) + (m.option ? ' (' + esc(huStr(m.option).slice(0, 24)) + ')' : '') + '</button> Or put the right link in Product Link 1, or type the Source Price yourself.</div></div>';
    }
    var why = /main supplier[^;]*/i.exec(note);
    return '<div class="hu-hint" style="margin-top:8px">' + esc(t + (why ? ' Auto-fill said: ' + why[0] + '.' : '')) + '</div>';
  }
  function hbWays(d) {
    var w = d && d.ways;
    if (!w) { return '<div class="hu-hint" style="margin-top:0">' + esc(HU_BR.err ? 'The sums could not be fetched (' + HU_BR.err + '). They follow your next change.' : HU_BR.idle || 'Put in the prime competitor\u2019s price and the source price: the profit of every way to sell appears here.') + '</div>'; }
    var cols = w.prices || [], col = HU_BR.col && cols.some(function (p) { return p.k === HU_BR.col; }) ? HU_BR.col : (w.best && w.best.price) || 'p2', has = w.cost != null, fee = !!d.fee_view, room = d.room, b = w.best;
    var pct = '<div class="hb-boxes" style="align-items:center"><span class="hu-src-k">Sale event</span>' + [5, 10, 15, 20].map(function (p) { return '<button type="button" class="hb-box' + (p === w.pct ? ' on' : '') + '" data-hb-pct="' + p + '">' + p + '% off</button>'; }).join('') + '</div>';
    var best = '';
    if (b) {
      var pc = cols.filter(function (p) { return p.k === b.price; })[0] || {};
      best = '<div class="hb-prin"><b>Most likely to work for us</b>' + esc(b.name + ' at ' + hbM(b.list) + ' (' + (pc.label || '').toLowerCase() + ') leaves ' + hbM(b.profit) + ' an order' + (b.ok === 'pays' ? ': it pays the \u00a33 bar.' : b.ok === 'idea' ? ': an idea (\u00a32 to \u00a33).' : ': under the \u00a32 idea line.')) +
        (b.other ? ' ' + esc(b.other.name + ' at the same price leaves ' + hbM(b.other.profit) + '.') : '') +
        (b.sale ? ' ' + esc('In a sale event: listed at ' + hbM(b.sale.list) + ', the buyer pays ' + hbM(b.sale.pays) + ' and it leaves ' + hbM(b.sale.profit) + '.') : '') +
        (room ? '<div class="hb-prin-p">' + esc((room.level === 'room' ? 'The top of our band is used' : 'The bottom of our band is used') + ': ' + hbP(room.at3) + ' of the best sellers\u2019 units sold at ' + hbM(room.p3) + ' or more, ' + hbP(room.at2) + ' at ' + hbM(room.p2) + ' or more.') + '</div>' : '') +
        (b.cost_for_idea != null ? '<div class="hb-prin-p">' + esc('For \u00a32 at the top of the band the supplier would have to come down to ' + hbM(b.cost_for_idea) + '.') + '</div>' : '') + '</div>';
    } else if (!has) { best = hbNoCost(); }
    var th = '<tr><th>Way to sell</th>' + cols.map(function (p) { return '<th class="' + (p.k === col ? 'on' : '') + '"><button type="button" class="hb-box' + (p.k === col ? ' on' : '') + '" data-hb-col="' + p.k + '">' + esc(p.label) + ' \u00b7 ' + hbM(p.list) + '</button>' + (p.flag === 'under' ? '<div class="hb-flag"><i>\u2715</i>below their price</div>' : p.flag === 'over' ? '<div class="hb-flag"><i>!</i>above our band</div>' : '') + '</th>'; }).join('') + (has ? '<th>Lowest price that pays</th>' : '') + '</tr>';
    var rows = (w.routes || []).map(function (r) {
      return '<tr><td><b>' + esc(r.name) + '</b><div class="hb-sub">' + esc(r.sub || '') + '</div></td>' + cols.map(function (p) {
        var c = r.cells[p.k] || {}, isBest = b && b.route === r.k && b.price === p.k;
        return '<td class="' + (p.k === col ? 'on' : '') + (isBest ? ' best' : '') + '">' + (has ? '<b class="hb-pf">' + hbM(c.profit) + '</b> ' + hbOk(c) : '<b class="hb-pf">\u2014</b>') +
          (r.sale ? '<div class="hb-sub">buyer pays ' + hbM(c.pays) + (c.under ? ' <span class="hb-flag" style="display:inline"><i>\u2715</i>under their price</span>' : '') + '</div>' : '') +
          (fee && has ? '<div class="hb-sub">earning ' + hbM(c.earn) + '</div>' : '') + '</td>';
      }).join('') + (has ? '<td>' + (r.need3 ? '<div>' + hbM(r.need3.list) + ' for \u00a33' + (r.sale ? ' <span class="hb-sub" style="display:inline">(buyer pays ' + hbM(r.need3.pays) + ')</span>' : '') + '</div><div class="hb-sub">' + hbM(r.need2.list) + ' for \u00a32 \u00b7 ' + (r.band === 'pays' ? 'inside our band' : r.band === 'idea' ? 'an idea inside our band' : 'outside our band') + '</div>' : '') + '</td>' : '') + '</tr>';
    }).join('');
    var feeTbl = '';
    if (fee && has) {
      var pcol = cols.filter(function (p) { return p.k === col; })[0] || {};
      feeTbl = '<details class="hb-how" data-keep="fee"><summary>Fee lines at ' + esc(pcol.label || '') + ' (' + hbM(pcol.list) + ') \u00b7 Management only</summary><div class="scroll"><table class="hb-ways"><tr><th>Way</th><th>Buyer pays</th><th>Final value fee</th><th>Per order</th><th>Regulatory</th><th>Ad fee</th><th>Fees + VAT on fees</th><th>Order earning</th><th>Supplier</th><th>Clicks incl. VAT</th><th>VAT to HMRC</th><th>Profit</th></tr>' +
        (w.routes || []).map(function (r) { var c = r.cells[col] || {}; return '<tr><td><b>' + esc(r.name) + '</b></td><td>' + hbM(c.pays) + '</td><td>' + hbM(c.fvf) + '</td><td>' + hbM(c.per_order) + '</td><td>' + hbM(c.reg) + '</td><td>' + hbM(c.ad_fee) + '</td><td>' + hbM(c.deduct) + '</td><td>' + hbM(c.earn) + '</td><td>' + hbM(w.cost) + '</td><td>' + hbM(c.cpc_tot) + '</td><td>' + hbM(c.vat_hmrc) + '</td><td><b>' + hbM(c.profit) + '</b></td></tr>'; }).join('') + '</table></div>' +
        (w.even != null ? '<div class="hu-hint">Under ' + hbM(w.even) + ' General (' + w.general_rate + '% of the sale) costs less an order than the ' + hbM(w.ad_cost) + ' click allowance; above it the clicks cost less.</div>' : '') + '</details>';
    }
    return pct + best + '<div class="scroll"><table class="hb-ways">' + th + rows + '</table></div>' + feeTbl +
      '<div class="hu-hint">' + esc('Their price ' + hbM(w.their) + (d.their_ship ? ' = ' + hbM(d.their_item) + ' + ' + hbM(d.their_ship) + ' postage' : '') + (has ? ' \u00b7 supplier ' + hbM(w.cost) : '') + (d.cat && d.cat.name ? ' \u00b7 fee category: ' + d.cat.name + ' (from the ' + d.cat.by + ')' : '')) + '</div>' +
      hbHow('how-ways', 'How the sums are made', ['Every figure is worked by the hunters\u2019 calculator on the engine, to the penny: the same fee table and the same VAT.',
        'Price rule: we never sell under the competitor. Our band is their price + \u00a32 to + \u00a33; the first column is shown only for comparison.',
        'A sale event takes its percentage off OUR list price; the buyer pays the lower price and every fee is worked on that. A sale price under their price is marked.',
        '\u00a33 an order is the bar; \u00a32 to \u00a33 with demand is an idea.',
        'The pick is made on profit an order inside the band. It does not know which route brings more buyers: that is the judgement of the person approving.']);
  }
  function hbWaysWire(host) {
    var l = host.querySelectorAll('[data-hb-pct]'), i;
    for (i = 0; i < l.length; i++) { l[i].onclick = function () { HU_BR.pct = Number(this.getAttribute('data-hb-pct')) || 5; huBrSoon(0, true); }; }
    l = host.querySelectorAll('[data-hb-col]');
    for (i = 0; i < l.length; i++) { l[i].onclick = function () { HU_BR.col = this.getAttribute('data-hb-col'); huBrRender(); }; }
    l = host.querySelectorAll('[data-hb-usemain]');
    for (i = 0; i < l.length; i++) { l[i].onclick = huUseMain; }
  }
  /* 26 Dec 2026 (owner: "the very same brief, under the same rules, on the Local Hunting page"): the brief drawn into
     any element of another page, by the functions above and nothing else: the head line, the verdict, the market (or
     the "being read" hint), the listing's own sales, the life cycle and the ways to sell. Those functions read
     HU_BR.period, .col, .plots, .err and .idle, so the five are set from `opt` for the length of the draw and put back
     afterwards: this page's own brief is never disturbed, and the other page keeps its own period, column and sale %.
     A click on a period, a column or a sale % is handed to opt.onPeriod(p), opt.onCol(c) or opt.onPct(n); the other
     page then draws again. The same brief is not drawn twice (open boxes and a pointer on a chart are left alone).
     Returns true when it drew. */
  window.HB_PANE = {
    /* what is still on its way, the same two things huBrNow above looks for: Terapeak and the purchase history.
       28 Dec 2026: the photograph of the history page was still waited for here, though it has not been taken since
       26 Dec, so the pages that draw this pane (Local Hunting, the Market data box) kept asking for five minutes. */
    waiting: function (d) { return !!(d && ((!d.tp && d.keyword) || (d.item_id && !d.hist && !d.hist_err))); },
    draw: function (host, d, opt) {
      if (!host || !d) { return false; }
      opt = opt || {};
      var per = HB_PERIODS.some(function (p) { return p[0] === opt.period; }) ? opt.period : 'r90', col = opt.col || '', err = opt.err || '', idle = opt.idle || '';
      var sig = JSON.stringify([Object.assign({}, d, { at: '' }), per, col, err, idle]);
      if (host.__hbSig === sig && host.firstChild) { return false; }
      var mine = { period: HU_BR.period, col: HU_BR.col, plots: HU_BR.plots, err: HU_BR.err, idle: HU_BR.idle }, open = {}, l, i;
      HU_BR.period = per; HU_BR.col = col; HU_BR.plots = {}; HU_BR.err = err; HU_BR.idle = idle; HU_BR.pane = 1;
      try {
        l = host.querySelectorAll('details[data-keep]');
        for (i = 0; i < l.length; i++) { if (l[i].open) { open[l[i].getAttribute('data-keep')] = 1; } }
        host.classList.add('hb');
        host.innerHTML = '<div class="hb-h">Decision brief <span>' + (d.keyword ? '\u201c' + esc(d.keyword) + '\u201d' : '') + (d.item_id ? ' \u00b7 item ' + esc(d.item_id) : '') + '</span></div>' + hbVerdict(d) +
          (d.tp ? hbMarket(d) : '<div class="hb-sec"><h4>The market</h4><div class="hu-hint" style="margin-top:0">Terapeak (30 days, 90 days, 2 years) is not in yet. The charts and their findings land here by themselves.</div></div>') +
          hbHistory(d) + hbLife(d) +
          '<div class="hb-sec"><h4>Ways to sell <span>the profit by CPC, by General and in a sale event, at their price, + \u00a32 and + \u00a33</span></h4>' + hbWays(d) + '</div>' +
          (d.dg && window.DG ? '<div class="hb-sec">' + window.DG.html(d.dg) + '</div>' : '');
        if (window.DG) { window.DG.wire(host); }
        l = host.querySelectorAll('details[data-keep]');
        for (i = 0; i < l.length; i++) { if (open[l[i].getAttribute('data-keep')]) { l[i].open = true; } }
        hbWire(host);   /* the plots keep their own figures from here on: HU_BR.plots can go back to this page's */
        l = host.querySelectorAll('[data-hb-per]');
        for (i = 0; i < l.length; i++) { l[i].onclick = function () { if (typeof opt.onPeriod === 'function') { opt.onPeriod(this.getAttribute('data-hb-per')); } }; }
        l = host.querySelectorAll('[data-hb-col]');
        for (i = 0; i < l.length; i++) { l[i].onclick = function () { if (typeof opt.onCol === 'function') { opt.onCol(this.getAttribute('data-hb-col')); } }; }
        l = host.querySelectorAll('[data-hb-pct]');
        for (i = 0; i < l.length; i++) { l[i].onclick = function () { if (typeof opt.onPct === 'function') { opt.onPct(Number(this.getAttribute('data-hb-pct')) || 5); } }; }
        host.__hbSig = sig;
      } finally {
        HU_BR.period = mine.period; HU_BR.col = mine.col; HU_BR.plots = mine.plots; HU_BR.err = mine.err; HU_BR.idle = mine.idle; HU_BR.pane = 0;
      }
      return true;
    }
  };
  /* the old names the rest of the page calls: a change of any price box re-works the sums; a Terapeak read re-draws the brief */
  function huAfTerapeak(tp) { if (tp) { huBrSoon(150, !(HU_BR.d && HU_BR.d.tp)); } else { huBrReset(); } }
  function huCalcIdle(msg) { HU_BR.idle = msg || ''; huBrSoon(60); }
  function huCalcSoon() { huBrSoon(450); }
  /* Clear: empties both links, every box the auto-fill filled (boxes the hunter typed stay), the chips and the graphs */
  function huAfClear() {
    /* 25 Dec: emptying the form ends a one-click run and takes its band away ("Not submitted — …" stood over an empty form) */
    if (HU_AUTO) { huAutoStop('', ''); } else { huAutoBand('', ''); }
    for (var i = 0; i < HU_FLAT.length; i++) {
      var f = HU_FLAT[i], el = huEl(f.id);
      if (el && HU_AF_SET[f.col] != null && huStr(el.value) === HU_AF_SET[f.col]) { el.value = ''; }
    }
    HU_AF_SET = {}; HU_AF_SRC = {}; huAfChips({});
    if (HU_AF_TIMER) { clearInterval(HU_AF_TIMER); HU_AF_TIMER = 0; }
    HU_AF = null; HU_AF_LASTAUTO = ''; try { localStorage.removeItem('m98m:huAf'); } catch (e) {}
    huAfTrackRender();
    for (var g = 0; g < HU_FLAT.length; g++) { var gi = huEl(HU_FLAT[g].id + 'Img'); if (gi) { gi.remove(); } }
    if (huEl('huAfEbay')) { huEl('huAfEbay').value = ''; }
    if (huEl('huAfAli')) { huEl('huAfAli').value = ''; }
    if (huEl('huAfKw')) { huEl('huAfKw').value = ''; }
    HU_AF_BASE = { eb: '', al: '' };            /* an emptied form has no pair: the next two links are both new */
    HU_SUP_SEQ++; huSupRender(null);
    huAfTerapeak(null); huAfMsg('Cleared — paste new links to research another item.');
    huCalcSoon();
  }
  /* the hunter's exact research phrase, cleaned the way the engine keys Terapeak reads (lower case, one space, no quotes) */
  function huAfPhrase() { return huStr((huEl('huAfKw') || {}).value).replace(/["\u201c\u201d']/g, '').replace(/\s+/g, ' ').toLowerCase().slice(0, 60); }
  /* 28 Dec 2026 (owner: "three links are needed, it gets one, and that one is wrong"): the suppliers AliExpress itself finds
     by photo, each read live. Same product = the same photo; a look-alike is shown apart and never filled in by itself. */
  var HU_SUP = null, HU_SUP_SEQ = 0;
  function huSupUrl(pid) { return 'https://www.aliexpress.com/item/' + pid + '.html'; }
  function huSupBox(n) { var f = huFieldFor(n === 1 ? 'Product Link 1 Main supplier' : 'Product Link ' + n); return f ? huEl(f.id) : null; }
  function huSupCard(x, kind) {
    var url = huSupUrl(String(x.pid).replace(/\D/g, '')), in1 = [1, 2, 3].filter(function (n) { var b = huSupBox(n); return b && huAfAliId(b.value) === String(x.pid); })[0];
    var img = /^https:\/\/[a-z0-9.\-]+\.(aliexpress-media\.com|alicdn\.com)\//i.test(String(x.img || '')) ? '<img loading="lazy" referrerpolicy="no-referrer" src="' + esc(x.img) + '" alt="">' : '';
    var ship = !x.at || x.not_asked ? '' : x.ship_uk === false ? 'no UK delivery' : x.ship_uk == null ? 'UK delivery not read' : (x.ship_kind === 'choice' ? 'Choice: ' + (x.ship > 0 ? '\u00a3' + Number(x.ship).toFixed(2) + ' delivery' : 'delivery') + (x.ship_over > 0 ? ', free over \u00a3' + x.ship_over : '') : x.ship > 0 ? '+ \u00a3' + Number(x.ship).toFixed(2) + ' delivery' : 'free delivery') + (x.days_min != null && x.days_max != null ? ' \u00b7 ' + x.days_min + '\u2013' + x.days_max + ' days' : '');
    var facts = !x.at ? '' : '<div>' + (x.rating != null ? esc(x.rating) + '\u2605' : 'unrated') + ' \u00b7 ' + (x.sold != null ? hbN(x.sold) + (/\+/.test(String(x.sold_text || '')) ? '+' : '') + ' sold' : 'sold not given') + ' \u00b7 stock ' + hbN(x.stock) + '</div>';
    var b = (kind === 'main' ? [] : huStr((huEl('huAfAli') || {}).value) ? [2, 3] : [1]).map(function (n) { return '<button type="button" class="minibtn" data-sup="' + n + '" data-pid="' + esc(String(x.pid).replace(/\D/g, '')) + '">' + (n === 1 ? 'Use as main supplier' : 'Link ' + n) + '</button>'; }).join('');
    return '<div class="hu-sup-c' + (in1 ? ' on' : '') + '"><a href="' + url + '" target="_blank" rel="noopener noreferrer">' + img + '</a>' +
      '<div class="p">' + (x.price != null ? '\u00a3' + Number(x.price).toFixed(2) + (x.price_to > x.price ? '\u2013' + Number(x.price_to).toFixed(2) : '') : 'no price') + '</div>' + (ship ? '<div>' + esc(ship) + '</div>' : '') + facts +
      '<div class="n" title="' + esc(x.title || '') + '">' + esc(x.title || '') + '</div>' + (x.why ? '<div class="y">' + esc(x.why) + '</div>' : '') + (kind === 'main' && x.other ? '<div class="y">looks like a different product: its title and its photos differ from the eBay listing</div>' : kind === 'main' && x.taken ? '<div class="y">its price was taken on your word that it is the same product</div>' : '') +
      '<div class="b">' + (in1 ? '<b style="color:var(--ok)">Link ' + in1 + '</b>' : b) + (kind === 'main' && x.other && x.price != null ? '<button type="button" class="minibtn" data-usemain="1">Same product \u00b7 use \u00a3' + Number(x.price).toFixed(2) + '</button>' : '') + '</div></div>';
  }
  function huSupRender(d) {
    var host = huEl('huAfSup'); if (!host) { return; }
    if (d !== undefined) { HU_SUP = d; }
    var s = HU_SUP; if (!s) { host.style.display = 'none'; host.innerHTML = ''; return; }
    var det = host.querySelector('details'), open = !!(det && det.open), same = s.same || [], like = s.like || [];
    host.style.display = '';
    host.innerHTML = '<div class="hu-tp-t">Suppliers by picture <span style="font-weight:400;color:var(--text-2)">\u00b7 read from AliExpress ' + esc(hbWhen(s.at)) + '</span></div>' +
      (s.failed ? '<div class="hu-hint">AliExpress\u2019s picture search did not answer this time. Press Auto-fill again, or add links 2 and 3 by hand.</div>' : (s.notes || []).length ? '<div class="hu-hint">One of the two picture searches did not answer, so this list may be incomplete.</div>' : '') +
      (s.main && s.main.exists ? '<div class="hu-sup-h" style="margin-top:0">Main supplier</div><div class="hu-sup">' + huSupCard(s.main, 'main') + '</div>' : '') +
      (s.failed ? '' : '<div class="hu-sup-h">Same photo: ' + same.length + '</div>' + (same.length ? '<div class="hu-sup">' + same.map(function (x) { return huSupCard(x, 'same'); }).join('') + '</div>' : '<div class="hu-hint">None of the suppliers found carries the very same photo.</div>')) +
      /* 28 Dec: fewer than two usable suppliers with the same photo = the look-alikes stand open, the nearest three read in full */
      (like.length ? '<details' + (open || same.filter(function (x) { return !x.why; }).length < 2 ? ' open' : '') + '><summary>Look-alikes, compare the photo, then press Link 2 or Link 3: ' + like.length + '</summary><div class="hu-sup" style="margin-top:8px">' + like.map(function (x) { return huSupCard(x, 'like'); }).join('') + '</div></details>' : '');
    [].forEach.call(host.querySelectorAll('[data-usemain]'), function (b) { b.onclick = huUseMain; });
    huBrRender();   /* box 8 names the supplier link when it is the reason for an empty Source Price */
    [].forEach.call(host.querySelectorAll('[data-sup]'), function (b) {
      b.onclick = function () {
        var n = Number(b.getAttribute('data-sup')), url = huSupUrl(b.getAttribute('data-pid')), box;
        if (n === 1) { box = huEl('huAfAli'); if (box) { box.value = url; box.dispatchEvent(new Event('input', { bubbles: true })); } return; }
        box = huSupBox(n); if (box) { box.value = url; box.dispatchEvent(new Event('input', { bubbles: true })); huTimeTouch(); huSupRender(); }
      };
    });
  }
  /* 28 Dec 2026, evening (owner: "no figure at all here, what is the issue"): Product Link 1 was read as a different
     product, so Auto-fill took no price and the calculator had no cost. The hunter chose that link: one press says
     "it is the same product" and its price (the cheapest option in stock) goes into Source Price, its photo into
     Image Link when that box is empty, and the sums are worked at once. */
  function huUseMain() {
    var m = HU_SUP && HU_SUP.main; if (!m || m.price == null) { return; }
    var f = huFieldFor('Source Price'), box = f ? huEl(f.id) : null, v = Number(m.price).toFixed(2);
    if (box) { box.value = v; HU_AF_SET['Source Price'] = v; box.dispatchEvent(new Event('input', { bubbles: true })); }
    var fi = huFieldFor('Image Link'), bi = fi ? huEl(fi.id) : null;
    if (bi && huStr(bi.value) === '' && m.img) { bi.value = m.img; HU_AF_SET['Image Link'] = m.img; bi.dispatchEvent(new Event('input', { bubbles: true })); }
    m.other = false; m.taken = true; huTimeTouch(); huSupRender(); huBrSoon(0, true);
  }
  /* the eBay link alone: which suppliers carry its photo, so that the main one can be picked from them */
  function huSupAsk(ebay) {
    var mine = ++HU_SUP_SEQ;
    api('huntSuppliers', { ebay_url: ebay }).then(function (d) {
      if (mine !== HU_SUP_SEQ || huStr((huEl('huAfEbay') || {}).value) !== ebay || HU_AF) { return; }
      huSupRender(d);
    }).catch(function () { /* the boxes and the AliExpress link still work without it */ });
  }
  function huAfPoll() {
    if (!HU_AF || !HU_AF.job) { return; }
    if (!huEl('huAfSec')) { clearInterval(HU_AF_TIMER); HU_AF_TIMER = 0; return; }
    api('huntAutofillJob', { job_id: HU_AF.job }).then(function (d) {
      if (!HU_AF) { return; }
      /* every poll merges what has landed so far — Terapeak, the main supplier + writing, the backups — and the tracker
         shows each stage's state and time (20 Dec, owner: "show what is done, what is running, what is queued") */
      if (!HU_AF.t0 && d.created_at) { HU_AF.t0 = Date.parse(d.created_at) || Date.now(); }
      HU_AF.stages = d.stages || {}; HU_AF.typical = d.typical || HU_AF.typical || {}; HU_AF.tpJob = d.tp_job || null; HU_AF.status = d.status; HU_AF.robotHold = d.robot_hold || ''; HU_AF.api = d.status === 'api' || !!d.sup; HU_AF.note = d.note || '';
      if (d.lanes) { HU_LANES = d.lanes; huLanesRender(); }
      var hadTp = HU_AF.tpShown;
      huAfApply(d.fields || {}, HU_AF.draft, d.src || {});
      if (d.sup && (!HU_SUP || HU_SUP.at !== d.sup.at)) { huSupRender(d.sup); }
      if (d.tp && (d.tp.r30 || d.tp.r90 || d.tp.r730)) { huAfTerapeak(d.tp); HU_AF.tpShown = true; }
      var st = HU_AF.stages;
      var writing = d.status === 'done' && !st.write && Date.now() - HU_AF.t0 < 180000;
      if (writing) {
        /* the suppliers are in; the reader is still writing the title + description (lands a few seconds later) */
        huAfMsg('Suppliers finished in ' + huFmtS(Date.now() - HU_AF.t0) + (d.note ? ' — ' + d.note : '') + '. The listing title and description are being written now.');
        try { localStorage.setItem('m98m:huAf', JSON.stringify(HU_AF)); } catch (e) {}
        huAfTrackRender();
        return;
      }
      if (d.status === 'done' || d.status === 'error') {
        if (!HU_AF.doneMs) {
          HU_AF.doneMs = Date.now() - HU_AF.t0;
          huAfMsg(d.status === 'done'
            ? 'All stages finished in ' + huFmtS(HU_AF.doneMs) + (d.note ? ' — ' + d.note : '') + '. Check every block, then Submit.'
            : 'The supplier pass could not finish: ' + (d.note || 'unknown') + '. Fill links 2–3, source price and description by hand.');
          try { localStorage.removeItem('m98m:huAf'); } catch (e) {}
        } else if (HU_AF.tpShown && !hadTp) { huAfMsg('Terapeak landed after the finish — 30 days, 90 days and 2 years with graphs (below, and under the Terapeak boxes).'); }
        clearInterval(HU_AF_TIMER); HU_AF_TIMER = 0;
        /* a Terapeak read that is late (20 Dec 01:24: job 35 finished at 2:55, its Terapeak read landed at 6:52) still
           reaches the form: keep looking every 10 s for up to 10 minutes after the press */
        if (!HU_AF.tpShown && Date.now() - HU_AF.t0 < 600000 && !(HU_AF.tpJob && HU_AF.tpJob.status === 'error')) { HU_AF_TIMER = setInterval(huAfPoll, 10000); }
        huAfTrackRender();
        return;
      }
      try { localStorage.setItem('m98m:huAf', JSON.stringify(HU_AF)); } catch (e) {}
      /* 27 Dec: a part whose reader has stopped is said first, in plain words; the red lines carry the reason */
      var mainIn = !!(st.main && !st.main.robot);
      var noTp = !HU_AF.tpShown && !!huLaneWord('tp', (HU_LANES || {}).tp);
      var noAli = !mainIn && (!!huLaneWord('ali', (HU_LANES || {}).ali) || !!(st.main && st.main.robot) || !!HU_AF.robotHold);
      if (noTp && noAli) { huAfMsg('eBay research filled. The supplier page cannot be read now — the red line says why and what to do. Terapeak is on hold; its boxes are not needed to submit.'); }
      else if (noAli) { huAfMsg('eBay research filled' + (HU_AF.tpShown ? ' and Terapeak is in' : '; Terapeak is being read') + '. The supplier page cannot be read now — the red line says why and what to do.'); }
      else if (noTp) { huAfMsg((mainIn ? 'Main supplier, source price and image are in.' : 'eBay research filled; the main supplier is being read.') + ' Terapeak is on hold and comes later; its five boxes are not needed to submit.'); }
      else if (mainIn) { huAfMsg('Main supplier, source price and image are in' + (st.tp ? '; Terapeak is in' : '; Terapeak still reading') + ' — the title and description are being written. ' + (HU_AF.api ? 'The suppliers found by picture are listed below.' : 'Links 2 and 3 are for the team to add.')); }
      else if (HU_AF.tpShown && !hadTp) { huAfMsg('Terapeak arrived — 30 days, 90 days and 2 years with graphs (below, and under the Terapeak boxes). The main supplier is being read in Hasib\u2019s Chrome.'); }
      else if (!HU_AF.tpShown) { huAfMsg('eBay research filled. Terapeak and the main supplier are being read now — watch the progress below.'); }
      huAfTrackRender();
    }).catch(function () {});
  }
  /* the stages are looked for every 2 s in the first 45 s (most runs end inside them), every 4 s up to 3 minutes, and
     every 15 s after that: a page left open on a reader that had stopped asked every 4 s for good (27 Dec) */
  function huAfStartPoll() {
    if (HU_AF_TIMER) { clearInterval(HU_AF_TIMER); }
    var mine = HU_AF_TIMER = setInterval(huAfPoll, 2000);
    setTimeout(function () { if (HU_AF_TIMER === mine) { clearInterval(mine); mine = HU_AF_TIMER = setInterval(huAfPoll, 4000); } }, 45000);
    setTimeout(function () { if (HU_AF_TIMER === mine) { clearInterval(mine); mine = HU_AF_TIMER = setInterval(huAfPoll, 15000); } }, 180000);
    huAfPoll(); huAfTrackRender();
  }
  function huAfWire() {
    var b = huEl('huAfGo'); if (!b) { return; }
    if (huEl('huAfClear')) { huEl('huAfClear').onclick = huAfClear; }
    huLanesRender(); huLanesAsk();
    if (HU_LANES_T) { clearInterval(HU_LANES_T); }
    HU_LANES_T = setInterval(function () { if (!huEl('huAfSec')) { clearInterval(HU_LANES_T); HU_LANES_T = 0; return; } if (!HU_AF_TIMER && !document.hidden) { huLanesAsk(); } }, 120000);
    /* 20 Dec (owner: "all data within seconds of one click"): the run starts by itself the moment BOTH links are in (auto),
       so the supplier read and Terapeak are under way while the hunter is still on the page; the press that follows gets
       the same job back (the engine reuses it) and shows whatever has landed, with the clock counted from the paste */
    HU_AF_LASTAUTO = ''; HU_AF_BASE = null; HU_AF_EDITED = false;
    var run = function (auto) {
      var eb = huStr((huEl('huAfEbay') || {}).value), al = huStr((huEl('huAfAli') || {}).value), kw = huAfPhrase();
      if (!eb) { if (!auto) { toast('Paste the prime eBay listing link first.'); } return; }
      var key = eb + '|' + al + '|' + kw;
      if (auto && key === HU_AF_LASTAUTO) { return; }
      HU_AF_LASTAUTO = key;
      HU_AF_BASE = { eb: huAfEbId(eb), al: huAfAliId(al) };   /* these two links now belong together */
      b.disabled = true; huAfMsg(auto ? 'Both links are in — the research has started by itself…' : 'Researching the eBay market for this item…');
      huTimeTouch();
      var t0 = Date.now();
      if (HU_AF_TIMER) { clearInterval(HU_AF_TIMER); HU_AF_TIMER = 0; }
      HU_AF = { t0: t0, status: 'ebay' }; HU_SUP_SEQ++; huSupRender(null); huAfTrackRender();
      api('huntAutofill', { ebay_url: eb, ali_url: al, kw: kw }).then(function (d) {
        b.disabled = false;
        var n = Object.keys(d.fields || {}).filter(function (k) { return huStr((d.fields || {})[k]); }).length;
        var jc = d.job && d.job.created_at ? Date.parse(d.job.created_at) : 0, pre = !!(jc && jc < t0 - 2000);
        HU_AF = d.job ? { job: d.job.id, draft: (d.fields || {})['Title'] || '', ebay: eb, ali: al, kw: kw, t0: pre ? jc : t0, pre: pre || !!auto, ebayMs: pre ? 0 : Date.now() - t0, ebayBoxes: n, read: d.read || 0, cached: !!d.cached,
          typical: d.typical || {}, api: d.job.status === 'api', stages: d.tp ? { tp: { at: new Date().toISOString(), ms: 0, cached: true } } : {}, status: 'pending' } : null;
        huAfApply(d.fields || {}, '', d.src || {});
        huBrCtx(d);
        if (d.tp && (d.tp.r30 || d.tp.r90 || d.tp.r730)) { if (HU_AF) { HU_AF.tpShown = true; } }
        if (HU_AF) { try { localStorage.setItem('m98m:huAf', JSON.stringify(HU_AF)); } catch (e) {} huAfStartPoll(); }
        huAfMsg('Filled from eBay in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s' + (d.cached ? ' (saved research, under 6 hours old)' : '') + ': keyword "' + (d.keyword || '') + '"' + (d.kw_typed ? ' (your exact phrase)' : '') + ', ' + (d.read || 0) + ' listings read. ' + ((d.notes || []).join(' ')) +
          (HU_AF ? (d.tp ? ' Terapeak was already read for this keyword — graphs below. The supplier pass has started.' : ' Terapeak and the supplier pass have started — watch the progress below.') : ' Add the AliExpress link and press Auto-fill again for the supplier side.'));
        huAfTrackRender();
      }).catch(function (e) { b.disabled = false; HU_AF = null; HU_AF_LASTAUTO = ''; huAfTrackRender(); huAfMsg('Auto-fill failed: ' + e.message); });
    };
    b.onclick = function () { run(false); };
    var aliOk = function () { return /aliexpress\.[a-z.]+\/item\/(?:[^\/]*\/)?\d{7,}/i.test(huStr((huEl('huAfAli') || {}).value)); };
    var ebOk = function () { return /\/itm\/|\b\d{12}\b/.test(huStr((huEl('huAfEbay') || {}).value)); };
    var aliIn = huEl('huAfAli');
    /* 27 Dec: which ONE link is new against the pair that last belonged together — 'eb', 'al', or '' (both new, neither
       new, or there was no whole pair before). A script's event brings no beforeinput, so on a fresh form the pair is
       taken as it stands and the run starts: the one-click path from the Hunting dashboard depends on that. */
    var oneNew = function () {
      if (!HU_AF_BASE) { huAfBaseTake(); }
      if (!HU_AF_BASE.eb || !HU_AF_BASE.al) { return ''; }
      var e = huAfEbId((huEl('huAfEbay') || {}).value) !== HU_AF_BASE.eb, a = huAfAliId((huEl('huAfAli') || {}).value) !== HU_AF_BASE.al;
      return e === a ? '' : (e ? 'eb' : 'al');
    };
    var WAIT_EB = 'The AliExpress link in the box is still the last item\u2019s: paste this item\u2019s AliExpress link and the rest starts by itself, or press Auto-fill to use this pair.';
    var WAIT_AL = 'New AliExpress link, but the eBay link in the box is still the last item\u2019s: paste this item\u2019s eBay link and the research starts by itself, or press Auto-fill to read this supplier for the same listing.';
    /* the pair is taken just before the hunter's first edit lands (beforeinput still sees the old value, and by then
       the draft keeper has poured); the cursor going in takes it too, for a browser that sends no beforeinput; and it
       is taken once the draft keeper has poured (it pours at 350 ms), for an edit that brings neither (a link set by
       an extension or a script, with only an input event) */
    var baseSoon = function () { if (!HU_AF_EDITED && huEl('huAfEbay') && huEl('huAfAli')) { huAfBaseTake(); } };
    var baseLock = function () { baseSoon(); HU_AF_EDITED = true; };
    [huEl('huAfEbay'), aliIn].forEach(function (el) { if (el) { el.addEventListener('focus', baseSoon); el.addEventListener('beforeinput', baseLock); } });
    setTimeout(baseSoon, 600);
    if (aliIn) { var autoGo = function () { if (aliOk() && ebOk()) { if (oneNew() === 'al') { if (!b.disabled) { huAfMsg(WAIT_AL); } return; } run(true); } }; aliIn.addEventListener('input', autoGo); aliIn.addEventListener('change', autoGo); }
    /* 19 Dec (owner: "microseconds"): the eBay research starts the moment a listing link is pasted, not when the button
       is pressed — the engine keeps it 6 hours, so the press that follows answers from the saved research at once */
    var ebIn = huEl('huAfEbay'), kwIn = huEl('huAfKw'), lastPre = '';
    if (ebIn) {
      var pre = function () {
        var v = huStr(ebIn.value), kw = huAfPhrase(), key = v + '|' + kw;
        if (!/\/itm\/|\b\d{12}\b/.test(v) || key === lastPre) { return; }
        /* the AliExpress link is already in: start the whole run now, not just the eBay side — unless that link is
           the last item's (27 Dec): then only the eBay side starts, and the page says what it waits for */
        var held = aliOk() && oneNew() === 'eb';
        if (aliOk() && !held) { lastPre = key; run(true); return; }
        lastPre = key;
        if (held && !b.disabled) { huAfMsg('New eBay link — its eBay research has started. ' + WAIT_EB); }
        api('huntAutofill', { ebay_url: v, ali_url: '', kw: kw }).then(function (d) {
          if (huStr(ebIn.value) === v) { huBrCtx(d); if (!HU_AF && !huStr((huEl('huAfAli') || {}).value)) { huSupAsk(v); } }
          if (huStr(ebIn.value) === v && !b.disabled) {
            /* asked again now: the other link may have come in while the eBay research ran, and then a run is under way */
            var wait = aliOk() && oneNew() === 'eb';
            if (wait || !aliOk()) { huAfMsg('eBay research ready — Terapeak is reading ' + (kw ? 'your phrase "' + kw + '"' : '"' + (d.keyword || '') + '"') + '. ' + (wait ? WAIT_EB : 'Paste the AliExpress link and press Auto-fill.')); }
          }
        }).catch(function () { lastPre = ''; });
      };
      ebIn.addEventListener('input', pre); ebIn.addEventListener('change', pre);
      /* after the two boxes' own handlers have judged the edit, the pair is not taken again from the boxes */
      [ebIn, aliIn].forEach(function (el) { if (el) { el.addEventListener('input', function () { HU_AF_EDITED = true; }); } });
      /* 20 Dec (owner): an exact research phrase starts its own Terapeak read the moment it is entered (Enter or leaving the box) */
      if (kwIn) { kwIn.addEventListener('change', pre); kwIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); pre(); } }); }
    }
    /* coming back to the page: the eBay research is re-applied first from the engine's saved copy (0.3 s), THEN the
       supplier + Terapeak poll runs, so the better supplier title and Terapeak figures land last and stay */
    try {
      var saved = JSON.parse(localStorage.getItem('m98m:huAf') || 'null');
      if (saved && saved.job) {
        HU_AF = saved;
        if (saved.ebay && huEl('huAfEbay') && !huStr(huEl('huAfEbay').value)) { huEl('huAfEbay').value = saved.ebay; lastPre = saved.ebay + '|' + (saved.kw || ''); }
        if (saved.ali && huEl('huAfAli') && !huStr(huEl('huAfAli').value)) { huEl('huAfAli').value = saved.ali; }
        if (saved.kw && huEl('huAfKw') && !huStr(huEl('huAfKw').value)) { huEl('huAfKw').value = saved.kw; }
        if (saved.ebay) {
          huAfMsg('Restoring this item\u2019s research\u2026');
          api('huntAutofill', { ebay_url: saved.ebay, ali_url: '', kw: saved.kw || '' }).then(function (d) { huAfApply(d.fields || {}, '', d.src || {}); huBrCtx(d); huAfStartPoll(); })
            .catch(function () { huAfStartPoll(); });
        } else { huAfStartPoll(); }
      }
    } catch (e) {}
  }

  function huSection(sec) {
    return '<div class="hu-sec' + (sec.cls ? ' ' + sec.cls : '') + '"><div class="hu-sec-h"><b>' + esc(sec.title) + '</b>' +
        (sec.hint ? '<span>' + esc(sec.hint) + '</span>' : '') + '</div>' +
      '<div class="hu-grid">' + sec.fields.map(huField).join('') + '</div></div>';
  }

  function huField(f) {
    var body;
    if (f.type === 'select') {
      body = '<select class="hu-sel" id="' + huAttr(f.id) + '"><option value=""></option>' +
        f.opts.map(function (o) { return '<option value="' + huAttr(o) + '">' + esc(o) + '</option>'; }).join('') +
        '</select>';
    } else if (f.type === 'area') {
      body = '<textarea class="hu-ta" id="' + huAttr(f.id) + '"' + (f.ph ? ' placeholder="' + huAttr(f.ph) + '"' : '') + '></textarea>' + (f.col === 'Comment' ? '<div id="huSysNote"></div>' +
        /* 1 Jan 2027 (owner): what the lister has to know. It rides in the same Comment column under its own mark, and only this part of the column reaches the lister */
        '<label for="huLsNote" style="display:block;margin-top:12px">Note for the lister</label><textarea class="hu-ta" id="huLsNote" maxlength="1500" placeholder="Which options to list or leave out, sizes and colours, what the pictures must show. The lister reads this on the listing job."></textarea>' : '');
    } else {
      body = '<input class="hu-in" id="' + huAttr(f.id) + '" type="text" autocomplete="off">';
    }
    return '<div class="field' + (f.wide ? ' hu-wide' : '') + '">' +
      '<label>' + esc(f.label || f.col) + ' <span class="hu-req" data-reqmark="' + huAttr(f.col) + '" style="display:none">required</span></label>' + body +
      (f.how && f.how.length ? '<ul class="hu-how">' + f.how.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' : '') +
      (f.hint ? '<div class="hu-hint">' + esc(f.hint) + '</div>' : '') +
      (f.col === 'TOP THREE SALES' ? '<div id="huCpcSug"></div>' : '') + '</div>';
  }

  /* the department choice repaints the compulsory marks and the header line — nothing else moves */
  function huReqMarks() {
    var need = {};
    huRequiredCols().forEach(function (c) { need[c] = true; });
    document.querySelectorAll('[data-reqmark]').forEach(function (s) {
      s.style.display = need[s.getAttribute('data-reqmark')] ? '' : 'none';
    });
  }
  function huApplyDept() {
    var box = huEl('huDeptBox');
    if (box) {
      box.querySelectorAll('.hu-dcard').forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-dept') === HU_DEPT);
      });
    }
    var now = huEl('huDeptNow'); if (now) { now.textContent = huDeptDef().label; }
    huReqMarks();
    var hint = huEl('huReqHint');
    if (hint) {
      hint.textContent = HU_DEPT === 'Duplicated'
        ? 'Duplicated item — the five core fields are enough; paste our existing listing as the Prime eBay Link'
        : (huDeptDef().label + ' — everything is compulsory except the Temu link');
    }
  }

  function huFieldFor(col) {
    var i;
    for (i = 0; i < HU_FLAT.length; i++) { if (HU_FLAT[i].col === col) return HU_FLAT[i]; }
    return null;
  }
  function huValue(col) {
    var f = huFieldFor(col), el = f ? huEl(f.id) : null;
    return el ? huStr(el.value) : '';
  }

  function huWireForm() {
    var i, el, price = {};
    for (i = 0; i < HU_PRICE_COLS.length; i++) { price[HU_PRICE_COLS[i]] = true; }
    for (i = 0; i < HU_FLAT.length; i++) {
      el = huEl(HU_FLAT[i].id);
      if (!el) { continue; }
      el.addEventListener('input', huTimeTouch);   /* the time tracker's clock starts at the first keystroke */
      if (price[HU_FLAT[i].col] || ['Category', 'Prime Competitor Selling Price', 'Total Competitors on main keyword', 'Ebay Link', 'Main Keyword Terapeak link'].indexOf(HU_FLAT[i].col) >= 0) {
        el.oninput = huCalcSoon;
        el.onchange = huCalcSoon;    /* the decision brief re-works its sums as these boxes change */
      }
    }
    el = huEl('huShip');
    if (el) { el.oninput = huCalcSoon; }
    el = huEl('huTheirShip');
    if (el) { el.oninput = huCalcSoon; }
    var db = huEl('huDeptBox');
    if (db) {
      db.querySelectorAll('.hu-dcard').forEach(function (b) {
        b.onclick = function () { HU_DEPT = b.getAttribute('data-dept') || 'Consistent'; huApplyDept(); var fd = huEl('huDeptFold'); if (fd) { fd.open = false; } };
      });
    }
    (function () {
      var f = huFieldFor('TOP THREE SALES'), el2 = f ? huEl(f.id) : null;
      if (el2) {
        el2.oninput = function () {
          var slot = huEl('huCpcSug');
          if (slot) { slot.innerHTML = huCpcSuggestHtml(el2.value); }
        };
      }
    })();
    /* the policy-violation warning rides the same blur moments as the duplicate check */
    ['Title', 'Main Keyword Terapeak link'].forEach(function (col) {
      var f = huFieldFor(col), el3 = f ? huEl(f.id) : null;
      if (el3) { el3.addEventListener('blur', function () { huRunPolicyCheck(true); }); }
    });
    huCalcIdle('');
    huEl('huClear').onclick = function () { huSetRevise(null); huResetForm(); huCalcIdle('Cleared. The sums follow your next price.'); };
    huEl('huSend').onclick = huSubmit;
    var dupBtn = huEl('huDupBtn'); if (dupBtn) { dupBtn.onclick = function () { huRunDupCheck(false); }; }
    /* auto-check when the hunter finishes the title or the main AliExpress link */
    ['Title', 'Product Link 1 Main supplier'].forEach(function (col) {
      var f = huFieldFor(col), el = f ? huEl(f.id) : null;
      if (el) { el.addEventListener('blur', function () { huRunDupCheck(true); }); }
    });
    var mf = huEl('huMineFold'); if (mf) { mf.addEventListener('toggle', huPaintMine); }
  }

  function huResetForm() {
    var i, el;
    for (i = 0; i < HU_FLAT.length; i++) { el = huEl(HU_FLAT[i].id); if (el) { el.value = ''; } }
    el = huEl('huShip'); if (el) { el.value = ''; }
    el = huEl('huLsNote'); if (el) { el.value = ''; }
    el = huEl('huTheirShip'); if (el) { el.value = ''; } HU_BR.shipSet = '';
    el = huEl('huPvBand'); if (el) { el.style.display = 'none'; el.innerHTML = ''; }
    el = huEl('huCpcSug'); if (el) { el.innerHTML = ''; }
    HU_PV_ACK = ''; HU_SYS = ''; huSysPaint();
  }

  /* 26 Dec 2026: the old Projected profit card (Apps Script calcProjectedProfit: one price, one route) is replaced by
     block "8 · Ways to sell" of the form: the hunters' calculator on the engine, every route, three prices. */

  // ---------- submission ----------
  /* 26 Aug (owner): warn the hunter when the product was hunted or REJECTED before, so nobody
     wastes time re-finding a dead product. Soft block: the first Submit after a match shows the
     history and asks for a second, deliberate click. */
  var HU_DUP_ACK = '';   // the title+link signature the hunter has acknowledged
  function huDupSig() { return huNorm(huValue('Title')) + '|' + huNorm(huValue('Product Link 1 Main supplier')); }
  function huNorm(v) { return String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function huRunDupCheck(silent, done) {
    var band = huEl('huDupBand');
    var title = huValue('Title'), link = huValue('Product Link 1 Main supplier');
    if (!band || (!title && !link)) { if (done) { done(0); } return; }
    api('huntDuplicateCheck', { title: title, link: link }).then(function (d) {
      if (!huEl('huDupBand')) { if (done) { done(0); } return; }
      var m = (d && d.matches) || [];
      /* In revise mode the product ALWAYS matches the hunt being revised — that is not history,
         it is the very row being fixed. Warning about it forced a second click on every revision
         (9 Sept, Irfan). Other matches still warn. */
      if (HU_REVISING) { m = m.filter(function (x) { return huStr(x.hunt_id) !== HU_REVISING; }); }
      if (!d || !d.checked || !m.length) {
        band.style.display = silent ? 'none' : 'block';
        if (!silent) { band.innerHTML = '<div class="hu-hint" style="margin:0;border:1px solid var(--gold-line);border-radius:9px;padding:8px 11px">No earlier hunt matches this product — you are clear to submit.</div>'; }
        if (done) { done(0); }
        return;
      }
      var rej = m.filter(function (x) { return x.status_label === 'rejected'; }).length;
      band.style.display = 'block';
      band.innerHTML = '<div style="border:1px solid ' + (rej ? 'var(--bad)' : 'var(--warn)') + ';border-radius:10px;padding:10px 13px;background:' + (rej ? 'var(--bad-soft,rgba(255,90,90,.08))' : 'var(--warn-soft)') + '">' +
        '<div style="font-weight:800;font-size:13px;color:' + (rej ? 'var(--bad)' : 'var(--warn)') + '">' +
          (rej ? '🚫 This product was REJECTED before' : '⚠️ This product has been hunted before') + ' · ' + m.length + ' record(s)</div>' +
        '<div style="margin-top:6px">' + m.map(function (x) {
          return '<div style="font-size:12px;padding:4px 0;border-top:1px solid var(--gold-line)"><b>' + esc(x.status_label) + '</b>' +
            ' · ' + esc(x.title) + ' · ' + esc(x.hunter).split('@')[0] + (x.date ? ' · ' + esc(String(x.date).slice(0,10)) : '') +
            ' · <span style="color:var(--text-3)">' + esc(x.match) + '</span>' +
            (x.reason ? '<div style="color:var(--text-2);font-size:11.5px">reason: ' + esc(x.reason) + '</div>' : '') + '</div>';
        }).join('') + '</div>' +
        '<div class="hu-hint" style="margin:8px 0 0">Read these before submitting. If it is genuinely different, Submit again to proceed.</div></div>';
      if (done) { done(m.length); }
    }).catch(function () { if (done) { done(0); } });
  }

  /* 25 Sept (owner): "if a product hunter is selecting that kind of item with those keywords
     again then give a warning" — the engine matches what is typed against the policy-violation
     archive (policyCheck). Same soft-gate shape as the duplicate check: the first Submit after a
     match shows the history and asks for a second, deliberate click. */
  var HU_PV_ACK = '';
  function huPvSig() { return huNorm(huValue('Title')) + '|' + huNorm(huValue('Main Keyword Terapeak link')) + '|' + huNorm(huValue('DESCRIPTION')); }
  /* one judgement as a box: what was found, why eBay stops it, how to stay safe */
  function huPvNote(v) {
    if (!v) { return ''; }
    var hi = v.lvl === 'high';
    return '<div class="pv-c ' + (hi ? 'high' : 'care') + '" style="margin:8px 0"><span class="pv-tag ' + (hi ? 'high' : 'care') + '">' + (hi ? 'Violation risk \u2014 keep away' : 'Violation care') + '</span> <b class="h">' + esc(v.t) + '</b> <span class="hu-hint" style="margin:0;display:inline">found: \u201c' + esc(v.hit) + '\u201d' +
      (v.of && v.of.title ? ' \u2014 ' + esc(v.of.title) + (v.of.at ? ' (' + esc(v.of.at) + ', ' + esc(v.of.account || '') + ')' : '') : '') + '</span><div>' + esc(v.why || '') + '</div><div class="safe">' + esc(v.safe || '') + '</div></div>';
  }
  function huRunPolicyCheck(silent, done) {
    var band = huEl('huPvBand');
    var title = huValue('Title'), kw = huValue('Main Keyword Terapeak link');
    if (!band || (!title && !kw)) { if (done) { done(0); } return; }
    api('policyCheck', { title: title, keyword: kw, description: huValue('DESCRIPTION') }).then(function (d) {
      if (!huEl('huPvBand')) { if (done) { done(0); } return; }
      var m = (d && d.matches) || [], notes = [d && d.risk, d && d.word].filter(Boolean), n = m.length + notes.length;
      if (!d || !d.checked || !n) {
        band.style.display = 'none';
        if (done) { done(0); }
        return;
      }
      band.style.display = 'block';
      band.innerHTML = notes.map(huPvNote).join('') + (m.length ? '<div class="pv-c high"><b class="h" style="color:var(--bad)">eBay removed items like this from us before</b>' +
        m.map(function (x) {
          return '<div style="padding:4px 0;border-top:1px solid var(--gold-line)"><b>' + esc(x.policy) + '</b> \u00b7 ' + esc(x.account) + (x.received_at ? ' \u00b7 ' + esc(String(x.received_at).slice(0, 10)) : '') +
            '<div style="color:var(--text-2)">' + esc(x.title) + (x.shared ? ' <span style="color:var(--text-3);font-size:11px">(matched on: ' + esc(x.shared) + ')</span>' : '') + '</div></div>';
        }).join('') + '</div>' : '') +
        '<div class="hu-hint" style="margin:8px 0 0">As drop shippers we cannot prove much to eBay, so leave it if in doubt. If yours is genuinely safe, say why in your suggestions and press Submit again.</div>';
      if (done) { done(n); }
    }).catch(function () { if (done) { done(0); } });
  }

  function huSubmit() {
    var btn = this, payload = { columns: {} }, i, col, v, ship;
    var needCols = huRequiredCols();
    var missing = [];
    for (i = 0; i < needCols.length; i++) { if (!huValue(needCols[i])) { missing.push(needCols[i]); } }
    if (missing.length) {
      toast(HU_DEPT === 'Duplicated'
        ? missing[0] + ' is required.'
        : 'A ' + huDeptDef().label.toLowerCase() + ' needs the full research — still empty: ' +
          missing.slice(0, 3).join(', ') + (missing.length > 3 ? ' + ' + (missing.length - 3) + ' more' : '') +
          '. Only the Temu link is optional.');
      var miss = huFieldFor(missing[0]);
      if (miss && huEl(miss.id)) { huEl(miss.id).focus(); }
      return;
    }
    for (i = 0; i < HU_PRICE_COLS.length; i++) {
      if (huFirstNumber(huValue(HU_PRICE_COLS[i])) === null) {
        toast(HU_PRICE_COLS[i] + ' needs a number — a range like "3.02 - 3.30" is fine.');
        return;
      }
    }
    /* soft duplicate gate: warn once, proceed on the acknowledged second click */
    if (huDupSig() !== HU_DUP_ACK) {
      var self = this;
      huRunDupCheck(false, function (n) {
        HU_DUP_ACK = huDupSig();
        if (n > 0) { toast('This product has been hunted before — see the note, then Submit again if it is different.'); }
        else { huSubmit.call(self); }   // clear — go straight through
      });
      return;
    }
    /* soft policy gate: a kind of item eBay removed before needs a second, deliberate click */
    if (huPvSig() !== HU_PV_ACK) {
      var self2 = this;
      huRunPolicyCheck(false, function (n) {
        HU_PV_ACK = huPvSig();
        if (n > 0) { toast('Violation warning \u2014 read it above the form, then press Submit again only if yours is safe.'); }
        else { huSubmit.call(self2); }   // clear — go straight through
      });
      return;
    }
    for (i = 0; i < HU_FLAT.length; i++) {
      col = HU_FLAT[i].col;
      v = huValue(col);
      if (v) { payload.columns[col] = v; }
    }
    var lsn = huStr(huEl('huLsNote') ? huEl('huLsNote').value : '');
    if (lsn) { payload.columns['Comment'] = (payload.columns['Comment'] ? payload.columns['Comment'] + '\n\n' : '') + HU_LS_MARK + lsn; }
    if (HU_SYS) { payload.columns['Comment'] = (payload.columns['Comment'] ? payload.columns['Comment'] + '\n\n' : '') + HU_SYS_MARK + HU_SYS; }
    payload.columns['Seasonal'] = HU_DEPT;   // the department rides the existing column
    /* 1 Jan 2027: the sheet's own rule still asks for the five Terapeak boxes of a New or Seasonal item; while Terapeak is on hold
       an empty one says so, in words, so the approver sees what was not read */
    if (HU_DEPT !== 'Duplicated' && huTpAway()) { HU_TP_ONLY.forEach(function (c) { if (!payload.columns[c]) { payload.columns[c] = HU_TP_NOTE; } }); }
    /* 19 Dec 2026 (owner): Zik Analytics is retired from the system. The live Apps Script still lists it in the New/Seasonal
       full set until its next deploy, so the column carries this note instead of a link — never shown, never asked for. */
    payload.columns['Image Link of Zik analytics'] = 'Not used — Zik retired 19 Dec 2026';
    ship = huStr(huEl('huShip') ? huEl('huShip').value : '');
    if (ship) { payload.shipping = ship; }

    /* R7-1: optimistic submit — the form clears the instant the click lands (Hasib: "same with
       product hunter when he adds the data there"). The draft keeper holds every keystroke
       until the server CONFIRMS; a refusal refills the whole form exactly as typed — and, on a
       revision, puts the form back into revise mode for the same hunt. */
    /* WO-11 §4: Management's override note rides the submit; the server logs it. */
    var ovEl = document.getElementById('huOvNote');
    if (ovEl && String(ovEl.value).trim()) { payload.override_note = String(ovEl.value).trim(); }
    var revId = HU_REVISING, revTitle = HU_REV_TITLE;
    if (revId) { payload.hunt_id = revId; huSetRevise(null); }
    /* a product finalised on the Hunting page (its eBay item is in the prime link): what is being sent is kept, so a
       refused save can put every box back */
    var autoSnap = HU_AUTO_SNAP, autoCols = (!revId && autoSnap && autoSnap.item && String(payload.columns['Ebay Link'] || '').indexOf(autoSnap.item) >= 0) ? payload.columns : null;
    HU_AUTO_SNAP = null;
    huResetForm();
    HU_AF_SET = {}; HU_AF_SRC = {}; huAfChips({}); huAfTerapeak(null);   // the next hunt starts without the last one's chips
    huCalcIdle(revId ? 'Revision sent. The sums follow your next hunt.' : 'Submitted. The sums follow your next hunt.');
    toast(revId ? 'Revision sent — saving…' : 'Hunt submitted — saving…');
    api(revId ? 'reviseHunt' : 'submitHunt', payload).then(function (res) {
      if (typeof draftClear === 'function') { draftClear('hunting'); }
      if (!revId) { huTimeEnd(res && res.hunt_id); }
      huAutoSaved(res && res.hunt_id);
      toast(revId ? (res && res.in_place
          ? 'Updated · ' + huStr(res.hunt_id) + ' — sent to the listing desk (stays approved)'
          : 'Revised · ' + huStr(res.hunt_id) + ' is back in the review queue')
        : 'Hunt saved · ' + huStr(res.hunt_id) +
          ((res.criteria_flags && res.criteria_flags.length) ? ' · ' + res.criteria_flags.length + ' criteria flag(s)' : ''));
      huLoadMine();
    }).catch(function (e) {
      var msg = String((e && e.message) || '');
      /* Two kinds of refusal. A VALIDATION refusal (a reason the hunter can act on) → restore the
         typing at once so they can fix it. A MAYBE-LANDED failure — timeout, overload, or the
         router's generic "request failed" (an internal error AFTER the row usually already
         landed) — must NOT dump the form back over a successful save (9 Sept, Irfan: "it says
         added, then it comes back on the whole form"). For those, VERIFY first: wait a few
         seconds for the server to finish, re-read the own list, and only restore if the save
         truly is not there. */
      var restore = function (note) {
        if (typeof draftRestore === 'function') { draftRestore('hunting'); }
        if (revId) { huFillFromRec(HU_MINE[revId], true); huSetRevise(revId, revTitle); }
        /* a finalised product's boxes were filled by the page, not typed, so the draft keeper holds none of them: what
           was sent goes back into every box that is empty */
        if (autoCols) { huFillFromRec(autoCols, true); HU_AUTO_SNAP = autoSnap; HU_AUTO_SENT = false; huCalcSoon(); huAutoBand('<b>' + esc(note) + '</b> Every box is back as it was; press Submit to try again.', 'stop'); }
        toast(note);
      };
      /* 11 Sept: Google's front door under evening peak answers with an HTML error page — the
         client sees "Unexpected token '<'" / "Failed to fetch". Those are MAYBE-LANDED, never a
         validation refusal (Irfan's evening hunts were being bounced back over saves that were
         about to land, or lost without a retry). */
      if (!/overloaded|timeout|did not answer|taking long|aborted|busy|request failed|unexpected token|failed to fetch|networkerror/i.test(msg)) {
        restore('NOT saved — ' + msg + ' · your typing is restored.');
        return;
      }
      toast('The server hiccupped — checking whether your ' + (revId ? 'revision' : 'hunt') + ' saved…');
      var wantTitle = huNorm(payload.columns['Title'] || '');
      setTimeout(function () {
        api('myHunts', { status: 'all' }).then(function (d) {
          var hunts = (d && d.hunts) || [], landed = false, i;
          if (revId) {
            for (i = 0; i < hunts.length; i++) {
              if (huStr(hunts[i].hunt_id) === revId) { landed = huStr(hunts[i].approval_status) !== HU_REVISION; break; }
            }
          } else {
            for (i = 0; i < hunts.length; i++) {
              if (wantTitle && huNorm(huStr(hunts[i]['Title'])) === wantTitle) { landed = true; break; }
            }
          }
          if (landed) {
            if (typeof draftClear === 'function') { draftClear('hunting'); }
            toast(revId ? 'Saved ✓ — the revision landed and is back in the review queue.'
              : 'Saved ✓ — your hunt landed. It is on your list below.');
            huAutoSaved('');
            huLoadMine();
          } else {
            /* Verified missing → ONE automatic resubmit before giving the form back. Safe by
               design: the server treats an own in-flight resubmit as a revision, never a dup. */
            toast('Not landed yet — submitting again automatically…');
            api(revId ? 'reviseHunt' : 'submitHunt', payload).then(function (res2) {
              if (typeof draftClear === 'function') { draftClear('hunting'); }
              toast('Saved ✓ on the retry · ' + huStr(res2.hunt_id));
              huAutoSaved(res2 && res2.hunt_id);
              huLoadMine();
            }).catch(function () {
              restore('NOT saved after a retry — ' + msg + ' · your typing is restored.');
              huLoadMine();
            });
          }
        }).catch(function () {
          /* Could not verify either way — keep the typing safe and say so honestly. A re-submit
             is safe: the server treats an own in-flight resubmit as a revision, never a dup. */
          restore('The server is slow — your typing is restored. Check "My hunts" first: it may have saved.');
        });
      }, 4000);
    });
  }

  // ---------- the Revise flow (R7-5: fix a hunt while it is pending or sent back) ----------
  var HU_REVISING = '', HU_REV_TITLE = '';

  function huSetRevise(id, title) {
    HU_REVISING = id || '';
    HU_REV_TITLE = HU_REVISING ? huStr(title) : '';
    var band = huEl('huRevBand'), send = huEl('huSend');
    if (band) {
      band.className = HU_REVISING ? 'hu-revband' : '';
      band.style.display = HU_REVISING ? '' : 'none';
      var revRec = HU_REVISING ? HU_MINE[HU_REVISING] : null;
      var revInPlace = !!revRec && huStr(revRec.approval_status) === HU_APPROVED;
      band.innerHTML = HU_REVISING
        ? '<span>' + (revInPlace ? 'Answering the listing desk on ' : 'Revising ') + '<b class="mono">' + esc(HU_REVISING) + '</b>' +
            (HU_REV_TITLE ? ' — ' + esc(HU_REV_TITLE.slice(0, 60)) : '') + '</span>' +
          '<span style="font-weight:500;color:var(--text-2)">' +
            (revInPlace
              ? 'Fix what the lister asked, then press Save update — it updates this approved hunt in place and tells the lister. It does not go back for approval.'
              : 'Fix what was asked, then press Save revision — it goes straight back into the review queue.') + '</span>' +
          '<button class="minibtn" id="huRevCancel" style="margin-left:auto">Cancel</button>'
        : '';
      var c = huEl('huRevCancel');
      if (c) {
        c.onclick = function () {
          huSetRevise(null); huResetForm();
          huCalcIdle('Revision cancelled — the form is a fresh hunt again.');
        };
      }
    }
    if (send) { send.textContent = HU_REVISING ? ((HU_MINE[HU_REVISING] && huStr(HU_MINE[HU_REVISING].approval_status) === HU_APPROVED) ? 'Save update' : 'Save revision') : 'Submit hunt'; }
  }

  /* what the hunter wrote and what the portal adds (a finalised product's score, sales and supplier) share one sheet
     column; they are kept apart here so the hunter's box holds only the hunter's words */
  var HU_SYS = '', HU_SYS_MARK = '[Portal note] ', HU_LS_MARK = '[For the lister] ';
  function huNote(v) {
    var s = huStr(v), i = s.indexOf(HU_SYS_MARK), own = s, sys = '', ls = '';
    if (i >= 0) { own = huStr(s.slice(0, i)); sys = huStr(s.slice(i + HU_SYS_MARK.length)); }
    else if (s.indexOf('Finalised on the Hunting page') === 0) { own = ''; sys = s; }
    i = own.indexOf(HU_LS_MARK);
    if (i >= 0) { ls = huStr(own.slice(i + HU_LS_MARK.length)); own = huStr(own.slice(0, i)); }
    return { own: own, sys: sys, lister: ls };
  }
  function huSysPaint() { var el = huEl('huSysNote'); if (el) { el.innerHTML = HU_SYS ? '<div class="hu-hint">The portal adds: ' + esc(HU_SYS) + '</div>' : ''; } }

  function huFillFromRec(rec, onlyEmpty) {
    if (!rec) { return; }
    var i, f, el, nt = huNote(rec['Comment']);
    if (!onlyEmpty || !HU_SYS) { HU_SYS = nt.sys; huSysPaint(); }
    el = huEl('huLsNote'); if (el && !(onlyEmpty && huStr(el.value) !== '')) { el.value = nt.lister; }
    for (i = 0; i < HU_FLAT.length; i++) {
      f = HU_FLAT[i]; el = huEl(f.id);
      if (!el) { continue; }
      if (onlyEmpty && huStr(el.value) !== '') { continue; }
      el.value = f.col === 'Comment' ? nt.own : huStr(rec[f.col]);
    }
  }

  function huStartRevise(id) {
    var rec = HU_MINE[id];
    if (!rec) { toast('That hunt is not on this list any more — refresh and try again.'); return; }
    var k = huStr(rec['Seasonal']).toLowerCase();
    HU_DEPT = k.indexOf('season') >= 0 ? 'Seasonal' : (k.indexOf('dup') >= 0 ? 'Duplicated' : 'Consistent');
    huApplyDept();
    huFillFromRec(rec, false);
    var el = huEl('huShip'); if (el) { el.value = ''; }
    huSetRevise(id, huStr(rec['Title']));
    huCalcSoon();
    var band = huEl('huRevBand');
    if (band && band.scrollIntoView) { band.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }

  // ---------- my hunts ----------
  var HU_MINE = {};          // hunt_id → record, for the Revise flow

  /* 25 Dec 2026: one question for the whole list; the boxes narrow it on the page, and the cards are drawn only while
     the box is open. Test rows (SELF-TEST …) are never shown. */
  var HU_MINE_ALL = [], HU_MINE_WANT = 'all';
  var HU_MINE_BOXES = [['all', 'All'], [HU_REVISION, 'Sent back to fix'], ['', 'Awaiting review'], [HU_APPROVED, 'Approved'], [HU_NOT_APPROVED, 'Not approved']];
  function huMineRows(want) { return want === 'all' ? HU_MINE_ALL : HU_MINE_ALL.filter(function (r) { return huStr(r.approval_status) === want; }); }
  function huPaintMine() {
    var fold = huEl('huMineFold'), box = huEl('huMineBody'), bar = huEl('huMineBoxes'), sum = huEl('huMineSum');
    if (!fold || !box) { return; }
    fold.style.display = HU_MINE_ALL.length ? '' : 'none';
    var rev = huMineRows(HU_REVISION).length, wait = huMineRows('').length;
    if (sum) { sum.innerHTML = (rev ? '<b style="color:var(--warn)">' + rev + ' sent back to fix</b> \u00b7 ' : '') + wait + ' awaiting review \u00b7 ' + HU_MINE_ALL.length + ' in all'; }
    if (!fold.open) { box.innerHTML = ''; return; }
    bar.innerHTML = HU_MINE_BOXES.map(function (b) { return '<button type="button" class="hi-box' + (HU_MINE_WANT === b[0] ? ' on' : '') + '" data-mine="' + huAttr(b[0]) + '">' + esc(b[1]) + ' <b>' + huMineRows(b[0]).length + '</b></button>'; }).join('');
    bar.querySelectorAll('[data-mine]').forEach(function (b) { b.onclick = function () { HU_MINE_WANT = b.getAttribute('data-mine'); huPaintMine(); }; });
    var rows = huMineRows(HU_MINE_WANT);
    box.innerHTML = rows.length ? rows.slice(0, 60).map(huMineItem).join('') + (rows.length > 60 ? '<div class="hu-hint">The newest 60 of ' + rows.length + ' are shown; every hunt is on the Hunt records page.</div>' : '')
      : '<div class="hu-hint" style="margin-top:0">None here.</div>';
    huWireMine(box);
  }
  function huLoadMine() {
    if (!huEl('huMineFold')) { return; }
    var hc = cachedCall('myHunts', { status: 'all' }, function (d) {
      HU_MINE_ALL = ((d && d.hunts) || []).filter(function (r) { return !/^\s*SELF-?TEST\b/i.test(huStr(r['Title'])); });
      HU_MINE = {};
      HU_MINE_ALL.forEach(function (r) { HU_MINE[huStr(r.hunt_id)] = r; });
      huPaintMine();
    });
    hc.done.catch(function (e) {
      var fold = huEl('huMineFold'); if (!fold || HU_MINE_ALL.length) { return; }
      fold.style.display = '';
      setHTML('huMineSum', 'could not be loaded just now');
      setHTML('huMineBody', '<div class="hu-hint" style="margin-top:0">' + esc(e.message) + ' <button class="minibtn" id="huMineRetry">Try again</button></div>');
      var r = huEl('huMineRetry'); if (r) { r.onclick = huLoadMine; }
    });
  }

  function huWireMine(box) {
    var btns = box.querySelectorAll('button[data-hurev]'), i;
    for (i = 0; i < btns.length; i++) {
      (function (b) { b.onclick = function () { huStartRevise(b.getAttribute('data-hurev')); }; })(btns[i]);
    }
  }

  function huMineItem(rec) {
    var st = huStr(rec.approval_status);
    var approved = st === HU_APPROVED;
    var decided = st !== '';
    var revisable = st === '' || st === HU_REVISION;   // mirror of the server's own gate
    var comment = huStr(rec['Comments']);          // column C — where the live sheet keeps review notes
    var account = huStr(rec['Account Selected']);
    var adv = huStr(rec['CPC Selling Chance']);
    var status = huStr(rec['Listing Status']);
    var mineN = huNote(rec['Comment']), mine = mineN.own;         // column AG — the hunter's own words

    return '<div class="hu-item">' +
      '<div class="hu-h"><span class="hu-t">' + esc(huStr(rec['Title']) || huStr(rec.hunt_id)) + '</span>' +
        huPill(rec) + huRawNote(rec) + '</div>' +
      '<div class="hu-meta"><span class="mono">' + esc(huStr(rec.hunt_id)) + '</span> · submitted ' +
        esc(fmtPkt(rec.ts, true) || huStr(rec['Date Added'])) + '</div>' +
      '<div class="hu-lg">' +
        (approved ? '<div class="hu-lr"><span class="k">Account Selected</span>' + huCell(account) + '</div>' : '') +
        (approved ? '<div class="hu-lr"><span class="k">CPC Selling Chance</span>' + huCell(adv) + '</div>' : '') +
        (status ? '<div class="hu-lr"><span class="k">Listing Status</span>' + huCell(status) + '</div>' : '') +
        '<div class="hu-lr"><span class="k">Source Price</span>' + huCellMoney(rec['Source Price']) + '</div>' +
        '<div class="hu-lr"><span class="k">Selling Price</span>' + huCellMoney(rec['E-Bey Caluclator + £4']) + '</div>' +
        '<div class="hu-lr"><span class="k">Our Profit</span>' + huCellMoney(rec['Our Profit']) + '</div>' +
        '<div class="hu-lr"><span class="k">ROI</span>' + huCellRoi(rec['ROI']) + '</div>' +
      '</div>' +
      (comment ? '<div class="hu-box ' + (approved ? 'hu-say' : (st === HU_REVISION ? 'hu-warn' : 'hu-bad')) + '">' +
        '<div class="k">' + (st === HU_REVISION ? 'What more is required' : 'Management comment') + '</div>' +
        '<div class="hu-txt">' + esc(comment) + '</div></div>' : '') +
      (!decided ? huFlags(rec.criteria_flags) : '') +
      (mine ? '<div class="hu-box"><div class="k">Your suggestions</div><div class="hu-txt">' + esc(mine) + '</div></div>' : '') +
      (mineN.lister ? '<div class="hu-box"><div class="k">Note for the lister</div><div class="hu-txt">' + esc(mineN.lister) + '</div></div>' : '') +
      /* R7-5 (Hasib): "the hunter can revise the information if he think there is something
         wrong, before the approval" — pending and sent-back rows carry the button. */
      (revisable ? '<div class="hu-btns" style="margin-top:10px"><button class="minibtn' +
        (st === HU_REVISION ? ' hu-revbtn' : '') + '" data-hurev="' + huAttr(huStr(rec.hunt_id)) + '">' +
        (st === HU_REVISION ? 'Revise & resubmit' : 'Revise this hunt') + '</button></div>' : '') +
    '</div>';
  }

  // ---------- the Item Policy Violation email archive (owner, 25 Sept) ----------
  /* "Email Archive of items policy violation … based on all accounts data … show all the items
     there." Built by the engine's policyScan out of eBay's own notices; this card renders it on
     the hunting page (the hunters' warning ground) and on Hunt approvals (Management's view). */
  function huPvArchCard(delay) {
    return '<details class="hu-fold enter ' + esc(delay || 'd3') + '" id="huPvFold" style="margin-top:16px"><summary>Violations study ' +
      '<span class="s" id="huPvSum">what eBay removed from our accounts, why, and how to stay safe</span></summary>' +
      '<div class="bd" id="huPvArch"><div class="spinner"></div></div></details>';
  }
  function huPvArchLoad() {
    if (!huEl('huPvArch')) { return; }
    api('policyArchive', {}).then(function (d) {
      var c = (d && d.counts) || {};
      setHTML('huPvSum', Number(c.notices || 0) + ' notices from eBay \u00b7 ' + (Number(c.last30) ? '<b style="color:var(--warn)">' + Number(c.last30) + ' in the last 30 days</b>' : 'none in the last 30 days'));
      setHTML('huPvArch', huPvStudyHtml(d));
    }).catch(function (e) { setHTML('huPvArch', '<div class="hu-hint" style="margin-top:0">The study could not load: ' + esc(e.message) + '</div>'); });
  }
  /* the study itself: the same panel on the Product Hunt Page, on Hunt approvals and on the Hunting dashboard */
  function huPvStudyHtml(d) {
    var rows = (d && d.rows) || [], c = (d && d.counts) || {}, KIND = { product: 'Keep away', words: 'Mind the words', setting: 'Listing setting' };
    if (!rows.length) { return '<div class="hu-empty">No violation on record yet.<span>The engine reads eBay\u2019s own notices every hour, on every account.</span></div>'; }
    var tag = function (x) { return '<span class="pv-tag ' + (x.lvl || '') + '">' + (x.lvl === 'care' && x.kind === 'product' ? 'Only with papers' : KIND[x.kind] || '') + '</span>'; };
    return '<div class="hu-tiles" style="margin-bottom:6px">' +
        '<div class="hu-tile"><span class="k">Notices from eBay</span><b class="num">' + Number(c.notices || 0) + '</b></div>' +
        '<div class="hu-tile"><span class="k">Items affected</span><b class="num" style="color:var(--bad)">' + Number(c.items || 0) + '</b></div>' +
        '<div class="hu-tile"><span class="k">Accounts hit</span><b class="num">' + Number(c.accounts || 0) + '</b></div>' +
        '<div class="hu-tile"><span class="k">Last 30 days</span><b class="num" style="color:var(--warn)">' + Number(c.last30 || 0) + '</b></div></div>' +
      '<div class="pv-grid">' + ((d && d.causes) || []).map(function (x) {
        return '<div class="pv-c ' + esc(x.lvl || '') + '"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b class="h">' + esc(x.t) + '</b>' + tag(x) + '<span class="hu-hint" style="margin:0 0 0 auto">' + x.n + ' notice' + (x.n === 1 ? '' : 's') + ' \u00b7 last ' + esc(String(x.last || '').slice(0, 10)) + '</span></div>' +
          '<div>' + esc(x.why) + '</div>' + ((x.items || []).length ? '<div class="hu-hint" style="margin:4px 0 0">Ours: ' + esc(x.items.join(' \u00b7 ')) + '</div>' : '') + (x.watch ? '<div class="hu-hint" style="margin:4px 0 0">Watch for: ' + esc(x.watch) + '</div>' : '') +
          '<div class="safe">' + esc(x.safe) + '</div></div>';
      }).join('') + '</div>' +
      '<details class="hu-fold" style="margin:0"><summary>Every notice <span class="s">' + rows.length + ' rows, newest first</span></summary><div class="bd"><div class="scroll"><table class="ir-tbl" style="min-width:860px"><thead><tr>' +
        ['When', 'Account', 'Cause', 'Item or word', 'eBay\u2019s reason', 'Hunted by'].map(function (t) { return '<th style="text-align:left">' + t + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.slice(0, 200).map(function (r) {
          var it = huStr(r.item_id);
          return '<tr><td style="text-align:left;white-space:nowrap;font-size:11.5px;color:var(--text-3)">' + esc(String(r.received_at || '').slice(0, 10)) + '</td><td style="text-align:left">' + esc(huStr(r.account)) + '</td>' +
            '<td style="text-align:left;font-weight:700">' + esc(huStr(r.cause_t)) + '</td><td style="text-align:left;max-width:300px">' + esc(huStr(r.what) || 'not named in the notice') +
              (it ? '<br><a class="hu-link" style="font-size:10.5px" href="https://www.ebay.co.uk/itm/' + huAttr(it) + '" target="_blank" rel="noopener noreferrer">' + esc(it) + '</a>' : '') + '</td>' +
            '<td style="text-align:left;max-width:340px;font-size:11.5px">' + esc(huStr(r.reason)) + '</td><td style="text-align:left;font-size:11.5px">' + esc(huStr(r.hunter).split('@')[0] || '\u2014') + '</td></tr>';
        }).join('') + '</tbody></table></div></div></details>' +
      '<div class="hu-hint">Read every hour from eBay\u2019s own messages on every account' + (d.newest_mail ? '; newest eBay message ' + esc(fmtPkt(d.newest_mail, true) || '') : '') + '. A new case joins this study, the warnings and the suggestions by itself.</div>';
  }
  window.HU_PV = { html: huPvStudyHtml, note: huPvNote };

  // ============================== HUNT APPROVALS ==============================
  VIEWS.huntQueue = {
    label: 'Hunt approvals',
    icon: '<path d="M4 5h16v14H4z"/><path d="M8 10h8M8 14h5"/><path d="m15.5 17.5 1.7 1.7 3.3-3.4"/>',
    roles: HU_QUEUE_ROLES,
    order: 16,
    prefetch: function () { return huFetchQueue(); },
    badge: function () { return (STATE.counts && STATE.counts.huntQueue) || 0; },
    render: function () {
      return '<div class="hgroup enter d1"><h1>Hunt approvals</h1>' +
          '<span class="sub">Oldest waits longest · nothing is listed until you decide</span>' +
          '<a class="minibtn" href="' + HU_BACKUP_URL + '" target="_blank" rel="noopener" ' +
            'title="Every hunt, mirrored as it happens: pending · approved · not approved" ' +
            'style="margin-left:auto">Backup sheet</a>' +
          '<button class="minibtn" id="huQRefresh" style="margin-left:8px">Refresh</button>' +
        '</div>' +
        /* Owner (22 Oct): the new-listing pipeline at a glance; R6 (Hasib): the per-hunter pulse.
           5 Dec (owner): ONE card — pipeline + pulse merged, every box a button that opens the rows
           it counts, the hunter table limited to Product Hunters, and the listers' load tables
           (per lister / per account / by day) gone from the page — the With listers box holds that
           breakdown on demand. */
        '<div class="card enter d1"><div class="hd">Hunting pulse' +
          '<span class="hint">pending \u2192 approved \u2192 sent \u2192 listed \u00b7 press any box to see the rows behind its number</span>' +
          '<a class="minibtn" href="#approvedArchive" style="margin-left:auto">Send to listers \u2192</a></div>' +
          '<div class="bd" id="huQStats"><div class="spinner"></div></div></div>' +
        '<div class="card enter d2" style="margin-top:14px"><div class="hd">Waiting for a decision ' +
          '<span class="hint">Approve · Send back for revision · Not approved — assigning a lister happens in the Approved archive</span></div>' +
          '<div class="bd" id="huQBody"><div class="spinner"></div></div>' +
        '</div>' +
        /* R7-5 (Hasib): "make the proper approval records" — every decided hunt, its decision,
           its comment and its account, searchable, newest first. */
        '<div class="card enter d3" style="margin-top:14px"><div class="hd">Decision records ' +
          '<span class="hint">every decision with its reason · newest first</span>' +
          '<input class="hu-in" id="huQRecFind" placeholder="Search title · hunter · reason · account" ' +
            'style="width:min(340px,50%);margin-left:auto;padding:7px 11px;font-size:12.5px"></div>' +
          '<div class="bd" id="huQRecords"><div class="spinner"></div></div>' +
        '</div>' + huPvArchCard('d3') +
        '<datalist id="huAccList"></datalist>' +
        '<datalist id="huListerList"></datalist>';
    },
    init: function () {
      huEl('huQRefresh').onclick = function () { huLoadQueue(); huLoadQueueStats(); huLoadListingLoad(); huLoadPendSend(); };
      huDecQRun();   // 12 Dec: decisions still being saved from an earlier visit carry on
      huEl('huQRecFind').oninput = function () { huPaintRecords(this.value); };
      HU_PULSE.drill = '';
      huLoadPickers();
      huLoadQueue();
      huLoadQueueStats();
      huLoadListingLoad();
      huLoadPendSend();
      huPvArchLoad();
    }
  };

  /* Owner (9 Sept): the returned-revisions decision desk — its own page. Every pending hunt whose
     Comments carry the "(revised ...)" stamp lands here instead of Hunt approvals: what was asked,
     what came back, and the same Approve / Send back / Not approved controls. */
  VIEWS.huntRevised = {
    label: 'Revision returns',
    icon: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    roles: HU_QUEUE_ROLES,
    order: 16.1,
    prefetch: function () { return huFetchQueue(); },
    badge: function () { return (STATE.counts && STATE.counts.huntRevised) || 0; },
    render: function () {
      return '<div class="hgroup enter d1"><h1>Revision <span class="goldtext">returns</span></h1>' +
          '<span class="sub">hunts the team revised after being sent back — read the trail, decide again</span>' +
          '<button class="minibtn" id="huRvRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div class="card enter d2"><div class="hd">Back for a decision ' +
          '<span class="hint">Approve needs an account, a lister, an advertising type and a deadline</span></div>' +
          '<div class="bd" id="huRvBody"><div class="spinner"></div></div>' +
        '</div>' +
        '<datalist id="huAccList"></datalist>' +
        '<datalist id="huListerList"></datalist>';
    },
    init: function () {
      huEl('huRvRefresh').onclick = function () { huLoadQueue(); };
      huDecQRun();
      huLoadPickers();
      huLoadQueue();
    }
  };

  /** The per-hunter pulse: one 'all' fetch, aggregated here — pending now, and the last 7 days'
      approved / rejected per person, newest business first. */
  /* ---------- Owner (18 Oct): the listing workload beside the approvals ----------
     "how much new listings are currently assigned to someone and how much for which account are
     assigned right now, with the breakdown of pending tasks with the dates breakdown, so i can
     check it when approving items." Engine `listingLoad`: every OPEN listing_new task plus 60 days
     of finished ones; statuses are the TASKS tab's own words. Three cuts of the same rows — per
     lister, per account, per day assigned — and a hint under every Lister box on the cards. */
  var HU_LOAD = { tasks: [], by: {}, at: 0, err: '' };
  var HU_TASK_SUBMITTED = 'Submitted — awaiting approval';   // §8.0b, verbatim (em dash)
  var HU_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function huDayLabel(d) {   // '2026-10-17' → '17 Oct'
    d = huStr(d);
    if (d.length < 10) { return '—'; }
    return Number(d.slice(8, 10)) + ' ' + (HU_MON[Number(d.slice(5, 7)) - 1] || '');
  }
  function huTodayPkt() { return new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10); }
  /* one word per task: where it is in the lister's hands */
  function huTaskWord(t) {
    if (!t.open) { return 'listed'; }
    if (t.status === HU_TASK_SUBMITTED) { return 'submitted'; }
    if (t.status === 'Working' || t.status === 'Updated') { return 'working'; }
    return 'pending';
  }
  function huListerName(email, tasks) {
    var i;
    for (i = 0; i < (tasks || []).length; i++) { if (huStr(tasks[i].lister)) { return huStr(tasks[i].lister); } }
    for (i = 0; i < HU_LISTERS.length; i++) { if (huStr(HU_LISTERS[i].email).toLowerCase() === email) { return huStr(HU_LISTERS[i].name).split(' — ')[0]; } }
    return email.split('@')[0] || email;
  }

  function huLoadListingLoad() {
    engineCall('listingLoad', {}, 20000).then(function (d) {
      HU_LOAD.tasks = (d && d.tasks) || []; HU_LOAD.at = Date.now(); HU_LOAD.err = '';
      HU_LOAD.by = {};
      HU_LOAD.tasks.forEach(function (t) {
        if (!t.open) { return; }
        var k = huStr(t.assigned_to).toLowerCase();
        (HU_LOAD.by[k] = HU_LOAD.by[k] || []).push(t);
      });
      huPaintPulse();
      huPaintListerHints(huQBox());
    }).catch(function (e) {
      HU_LOAD.err = String((e && e.message) || 'no answer');
      huPaintPulse();
      huPaintListerHints(huQBox());
    });
  }

  function huMixHtml(c) {   // pending · working · submitted, only the non-zero parts
    var parts = [];
    if (c.pending) { parts.push(c.pending + ' not started'); }
    if (c.working) { parts.push(c.working + ' being listed'); }
    if (c.submitted) { parts.push('<span style="color:var(--blue-2)">' + c.submitted + ' submitted</span>'); }
    return parts.length ? parts.join(' · ') : '—';
  }
  function huCountMap(m) {   // {a: 3, b: 1} → 'a 3 · b 1', biggest first
    return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; })
      .map(function (k) { return esc(k) + ' <b>' + m[k] + '</b>'; }).join(' · ') || '—';
  }

  /* the hint under a card's Lister box: what that person is holding right now */
  function huListerHint(box, inp) {
    var id = inp.getAttribute('data-lister');
    var hint = huPick(box, 'data-ldhint', id);
    if (!hint) { return; }
    var email = huStr(inp.value).toLowerCase();
    hint.style.color = '';
    if (!email) { hint.textContent = 'The listing_new task goes to this person.'; return; }
    if (!HU_LOAD.at) { hint.textContent = HU_LOAD.err ? 'Workload unknown right now — ' + HU_LOAD.err : 'Checking this lister’s workload…'; return; }
    var L = HU_LOAD.by[email] || [];
    var name = huListerName(email, L);
    if (!L.length) { hint.textContent = name + ' has no open listing task right now.'; hint.style.color = 'var(--ok)'; return; }
    var od = 0, sub = 0, accts = {}, oldest = '';
    L.forEach(function (t) {
      if (t.overdue) { od++; }
      if (huTaskWord(t) === 'submitted') { sub++; }
      accts[huStr(t.account) || '—'] = (accts[huStr(t.account) || '—'] || 0) + 1;
      if (!oldest || t.assigned_day < oldest) { oldest = t.assigned_day; }
    });
    hint.innerHTML = '<b>' + esc(name) + '</b> holds <b>' + L.length + '</b> open' +
      (od ? ' · <b style="color:var(--bad)">' + od + ' overdue</b>' : '') +
      (sub ? ' · ' + sub + ' submitted' : '') +
      ' · ' + huCountMap(accts) + ' · oldest ' + huDayLabel(oldest);
    hint.style.color = od ? 'var(--bad)' : (L.length >= 5 ? 'var(--warn)' : '');
  }
  function huPaintListerHints(box) {
    if (!box) { return; }
    var ins = box.querySelectorAll('input[data-lister]'), i;
    for (i = 0; i < ins.length; i++) { huListerHint(box, ins[i]); }
  }

  /* ---------- the pulse: one card, three feeds, one painter ----------
     hunts  = huntQueue {status:'all'} (every hunt, decided or not) — pending / revision / 7-day
              decisions / submissions, per hunter;
     pend   = approvedArchive (light call) — approved hunts not yet sent to a lister;
     HU_LOAD= engine listingLoad — open listing_new tasks (with listers) + 60 days of finished ones.
     approvedArchive defers its `sent` list unless asked with view:'sent' (a HUNTING_DB × TASKS
     join) — the old pipeline read it anyway and so printed With listers 0 · Listed 0 for ever. */
  var HU_PULSE = { hunts: null, pend: null, staff: null, staffErr: '', err: '', drill: '', hunter: '' };

  function huLoadPendSend() {
    api('approvedArchive', {}).then(function (d) {
      HU_PULSE.pend = (d && d.pending_send) || []; HU_PULSE.pendErr = '';
      huPaintPulse();
    }).catch(function (e) {
      /* 28 Dec 2026, night: an archive that could not be read is not a nought. The box says the list was not read, and why */
      HU_PULSE.pendErr = String((e && e.message) || 'no answer');
      huPaintPulse();
    });
  }

  function huLoadQueueStats() {
    if (!huEl('huQStats')) { return; }
    /* the hunter table lists Product Hunters only (5 Dec, owner: "Daniyal and Hasib are not
       hunters — remove them") — the role comes from the staff registry, never from this file */
    if (!HU_PULSE.staff) {
      api('assignableStaff', { roles: ['Product Hunter'] }).then(function (d) {
        HU_PULSE.staff = ((d && d.staff) || []).map(function (x) { return { email: huStr(x.email).toLowerCase(), name: huStr(x.name) }; });
        HU_PULSE.staffErr = '';
        huPaintPulse();
      }).catch(function (e) { HU_PULSE.staffErr = String((e && e.message) || 'no answer'); huPaintPulse(); });
    }
    api('huntQueue', { status: 'all' }).then(function (d) {
      var hunts = (d && d.hunts) || [];
      HU_PULSE.hunts = hunts; HU_PULSE.err = '';
      HU_RECORDS = hunts.filter(function (r) { return huStr(r.approval_status) !== ''; });
      HU_RECORDS.sort(function (a, b) { return String(b.ts).localeCompare(String(a.ts)); });
      huPaintRecords(huEl('huQRecFind') ? huEl('huQRecFind').value : '');
      huPaintPulse();
    }).catch(function (e) {
      HU_PULSE.err = String((e && e.message) || 'no answer');
      huPaintPulse();
      var rb = huEl('huQRecords');
      if (rb) { rb.innerHTML = '<div class="hu-hint" style="margin-top:0">Records ride the same fetch — press Refresh to retry.</div>'; }
    });
  }

  function huPkDay(ms) { return new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' }); }
  /* 18 Dec (owner): "Sunday ko include na karo — Sunday ko kaam nahi karte hamare larke, aur Sunday
     hamara working day nahi hota." A daily average that divides by raw calendar days reads about a
     seventh low, because it charges every hunter for a day nobody was meant to work. Every "a day"
     figure on this page divides by the days actually worked: the non-Sundays among the N days
     ending today, PKT — 26 of the last 30, 6 of the last 7. Work that DID land on a Sunday still
     counts in the total: the divisor is the fix, and nobody should lose a product for working one. */
  function huWorkDays(n) {
    var days = 0, i, base = Date.now() + 5 * 3600000;        /* PKT, the clock this page counts by */
    for (i = 0; i < n; i++) { if (new Date(base - i * 86400000).getUTCDay() !== 0) { days++; } }
    return days || 1;
  }
  /* A hunter doing a couple a day reads as 1.4; one who sent three all month must not read as a
     flat 0, so anything under one a day keeps a second decimal. Both are plain numbers, so the
     portal's own column sort still compares them as figures. */
  function huPerDay(n, days) {
    var a = (Number(n) || 0) / huWorkDays(days || 30);
    return a >= 1 ? (Math.round(a * 10) / 10) : (Math.round(a * 100) / 100);
  }
  function huIsHunter(rec) {
    var st = HU_PULSE.staff;
    if (!st) { return true; }   // registry not read yet / refused — show everyone rather than nobody
    var em = huStr(rec.hunter_email).toLowerCase(), nm = huStr(rec.hunter_name).toLowerCase();
    for (var i = 0; i < st.length; i++) {
      if (em && st[i].email === em) { return true; }
      if (!em && nm && st[i].name.toLowerCase() === nm) { return true; }
    }
    return false;
  }
  function huHunterLabel(rec) { return huStr(rec.hunter_name) || huStr(rec.hunter_email) || '(unknown)'; }

  /* one row of a drill table: {id, title, who, acct, when, st, cls, sub, jump} */
  function huDrillRows(rows, cols) {
    if (!rows.length) { return '<div class="hu-hint" style="margin-top:0">Nothing behind this number right now.</div>'; }
    var cap = 150, shown = rows.slice(0, cap);
    return '<div class="scroll"><table class="ir-tbl" style="min-width:680px"><thead><tr>' +
      '<th style="text-align:left">Product</th><th style="text-align:left">' + esc(cols.who) + '</th>' +
      '<th style="text-align:left">Account</th><th style="text-align:left">' + esc(cols.when) + '</th><th style="text-align:left">Where it stands</th></tr></thead><tbody>' +
      shown.map(function (r) {
        return '<tr class="hu-drow"' + (r.jump ? ' data-hu-jump="' + huAttr(r.jump) + '" title="Jump to this product in the queue"' : '') + '>' +
          '<td style="text-align:left;max-width:440px"><div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + huAttr(r.title) + '">' + esc(r.title || r.id || '—') + '</div>' +
            '<div class="hu-dsub"><span class="mono">' + esc(r.id || '') + '</span>' + (r.sub ? ' · ' + esc(r.sub) : '') + '</div></td>' +
          '<td style="text-align:left;white-space:nowrap">' + esc(r.who || '—') + '</td>' +
          '<td style="text-align:left;white-space:nowrap">' + esc(r.acct || '—') + '</td>' +
          '<td style="text-align:left;white-space:nowrap;font-size:11.5px;color:var(--text-3)">' + esc(r.when || '—') + '</td>' +
          '<td style="text-align:left;white-space:nowrap"><span class="pill ' + (r.cls || 'hu-view') + '" style="font-size:10px">' + esc(r.st || '—') + '</span></td></tr>';
      }).join('') + '</tbody></table></div>' +
      (rows.length > cap ? '<div class="hu-hint">Showing ' + cap + ' of ' + rows.length + ' rows.</div>' : '');
  }
  function huHuntRow(rec) {
    var st = huStr(rec.approval_status), came = huIsReturned(rec);
    var r = { id: huStr(rec.hunt_id), title: huStr(rec['Title']), who: huHunterLabel(rec), acct: huStr(rec['Account Selected']),
      when: fmtPkt(rec.ts, true) || huStr(rec['Date Added']) };
    if (st === '') { r.st = came ? 'Revised — decide again' : 'Awaiting review'; r.cls = 'hu-wait'; r.jump = r.id; }
    else if (st === HU_REVISION) { r.st = 'Sent back for revision'; r.cls = 'hu-rev'; }
    else if (st === HU_APPROVED) { r.st = 'Approved'; r.cls = 'hu-ok'; }
    else { r.st = st === HU_NOT_APPROVED ? 'Not approved' : st; r.cls = 'hu-no'; }
    if (st !== '') { r.sub = huStr(rec['Comments']).replace(/\s+/g, ' ').slice(0, 110); }
    return r;
  }
  function huTaskRow(t) {
    var w = huTaskWord(t);
    return { id: huStr(t.task_id), title: huStr(t.title), who: huListerName(huStr(t.assigned_to).toLowerCase(), [t]), acct: huStr(t.account),
      when: (t.open ? 'assigned ' + huDayLabel(t.assigned_day) + ' · due ' + huDayLabel(t.due_day) : 'listed ' + (fmtPkt(t.done_at, true) || huDayLabel(huStr(t.done_at).slice(0, 10)))) + (t.overdue ? ' · overdue' : ''),
      st: t.open ? huStr(t.status) || 'Pending' : 'Listed', cls: !t.open ? 'hu-ok' : (w === 'submitted' ? 'hu-view' : (w === 'working' ? 'hu-rev' : 'hu-wait')) };
  }

  function huPaintPulse() {
    var box = huEl('huQStats');
    if (!box) { return; }
    if (HU_PULSE.err && !HU_PULSE.hunts) {
      box.innerHTML = '<div class="hu-hint" style="margin-top:0">The pulse could not load: ' + esc(HU_PULSE.err) + ' — press Refresh to retry.</div>';
      return;
    }
    if (!HU_PULSE.hunts) { box.innerHTML = '<div class="spinner"></div>'; return; }
    var hunts = HU_PULSE.hunts, now = Date.now(), week = now - 7 * 86400000;
    var todayPk = huPkDay(now), ydayPk = huPkDay(now - 86400000), todayPkt = huTodayPkt();
    var monthPk = todayPk.slice(0, 7), monthName = HU_MON[Number(todayPk.slice(5, 7)) - 1] || '';
    var S = { pending: [], fresh: [], returned: [], revision: [], approved7: [], rejected7: [], decided7: 0,
      today: [], yday: [], week: [], month: [] };
    var per = {}, others = {};
    hunts.forEach(function (rec) {
      var st = huStr(rec.approval_status);
      var ts = Date.parse(huStr(rec.ts) || huStr(rec['Date Added']) || '') || 0;
      var isH = huIsHunter(rec), who = huHunterLabel(rec);
      var p = per[who] = per[who] || { pending: 0, revision: 0, approved7: 0, rejected7: 0, sub7: 0, sub30: 0, subMonth: 0, oldest: '', key: huQHunterKey(rec), isH: isH };
      if (st === '') {
        S.pending.push(rec); (huIsReturned(rec) ? S.returned : S.fresh).push(rec);
        p.pending++; if (!p.oldest || (ts && ts < Date.parse(p.oldest))) { p.oldest = huStr(rec.ts); }
        if (!isH) { others[who] = (others[who] || 0) + 1; }
      } else if (st === HU_REVISION) {
        S.revision.push(rec); p.revision++;
      } else if (ts >= week) {
        S.decided7++;
        if (st === HU_APPROVED) { S.approved7.push(rec); p.approved7++; } else { S.rejected7.push(rec); p.rejected7++; }
      }
      if (ts) {
        var d = huPkDay(ts);
        if (d === todayPk) { S.today.push(rec); }
        if (d === ydayPk) { S.yday.push(rec); }
        if (now - ts < 7 * 86400000) { S.week.push(rec); p.sub7++; }
        if (now - ts < 30 * 86400000) { S.month.push(rec); p.sub30++; }
        /* 18 Dec (owner): "show which individual uploaded how many products to the portal this
           month, and their last-30-days average." Every hunt a person submitted counts, whatever
           was decided about it afterwards — uploading is the work being measured, not approving.
           The month is the calendar month in PKT, the same day the rest of this page counts by. */
        if (d.slice(0, 7) === monthPk) { p.subMonth++; }
      }
    });
    var pend = HU_PULSE.pend;
    var openT = HU_LOAD.at ? HU_LOAD.tasks.filter(function (t) { return t.open; }) : null;
    var listed7 = HU_LOAD.at ? HU_LOAD.tasks.filter(function (t) { return !t.open && (Date.parse(huStr(t.done_at)) || 0) >= week; }) : null;
    var overdue = openT ? openT.filter(function (t) { return t.overdue; }).length : 0;
    var dueToday = openT ? openT.filter(function (t) { return !t.overdue && t.due_day === todayPkt; }).length : 0;
    var rate = S.decided7 ? Math.round(100 * S.approved7.length / S.decided7) : null;
    var byHunt = function (list) { return list.slice().sort(function (a, b) { return String(b.ts).localeCompare(String(a.ts)); }).map(huHuntRow); };
    var hc = { who: 'Hunter', when: 'Submitted' };

    /* the boxes: [key, row, label, value, colour, sub-caption, drill title, drill note, rows fn, cols] */
    var K = [
      ['pending', 1, 'Pending approval', S.pending.length, 'goldtext', S.fresh.length + ' fresh' + (S.returned.length ? ' · ' + S.returned.length + ' revised returns' : ''),
        'Waiting for a decision', 'every undecided hunt — press a row to jump to its card', function () { return byHunt(S.pending); }, hc],
      ['revision', 1, 'In revision', S.revision.length, 'var(--warn)', 'sent back · with the hunter',
        'Sent back for revision', 'awaiting the hunter\u2019s rework — they come back as revised returns', function () { return byHunt(S.revision); }, hc],
      ['tosend', 1, 'Approved · to send', pend ? pend.length : (HU_PULSE.pendErr ? '\u2014' : '…'), 'var(--warn)',
        pend ? 'approved, no lister yet' : (HU_PULSE.pendErr ? (/archive is for/i.test(HU_PULSE.pendErr) ? 'read by Management and the listing desk' : 'not read \u00b7 press Refresh') : 'reading the archive…'),
        'Approved, waiting to be sent', 'assign a lister on Send to listers', function () {
          return (pend || []).map(function (c) { return { id: huStr(c.hunt_id), title: huStr(c['Title']), who: huStr(c.hunter_name) || huStr(c.hunter_email) || huStr(c['Selected By']),
            acct: huStr(c['Account Selected']), when: fmtPkt(c.ts, true) || huStr(c['Date Added']), st: 'Approved · to send', cls: 'hu-ok' }; });
        }, hc],
      ['listers', 1, 'With listers', openT ? openT.length : (HU_LOAD.err ? '—' : '…'), 'var(--blue-2)',
        openT ? ((overdue ? '<span style="color:var(--bad)">' + overdue + ' overdue</span>' : 'none overdue') + (dueToday ? ' · ' + dueToday + ' due today' : '')) : (HU_LOAD.err ? 'task mirror not readable' : 'reading the task mirror…'),
        'Open new-listing tasks', 'who holds them · which account · assigned → due', function () {
          return (openT || []).slice().sort(function (a, b) { return String(a.due_day).localeCompare(String(b.due_day)); }).map(huTaskRow);
        }, { who: 'Lister', when: 'Assigned → due' }],
      ['listed', 1, 'Listed · 7 days', listed7 ? listed7.length : (HU_LOAD.err ? '—' : '…'), 'var(--ok)', 'tasks finished this week',
        'Listed in the last 7 days', 'finished listing tasks, newest first', function () {
          return (listed7 || []).slice().sort(function (a, b) { return String(b.done_at).localeCompare(String(a.done_at)); }).map(huTaskRow);
        }, { who: 'Lister', when: 'Listed on' }],
      ['approved7', 2, 'Approved · 7 days', S.approved7.length, 'var(--ok)', rate === null ? 'nothing decided this week' : rate + '% of ' + S.decided7 + ' decided',
        'Approved in the last 7 days', 'by the hunt\u2019s submission date', function () { return byHunt(S.approved7); }, hc],
      ['rejected7', 2, 'Rejected · 7 days', S.rejected7.length, S.rejected7.length ? 'var(--bad)' : '', rate === null ? '' : (100 - rate) + '% of ' + S.decided7 + ' decided',
        'Not approved in the last 7 days', 'the reason sits under each title', function () { return byHunt(S.rejected7); }, hc],
      ['today', 2, 'Submitted today', S.today.length, '', 'yesterday ' + S.yday.length,
        'Submitted today', 'PKT day · decided or not', function () { return byHunt(S.today); }, hc],
      ['yday', 2, 'Yesterday', S.yday.length, '', 'submitted', 'Submitted yesterday', 'PKT day', function () { return byHunt(S.yday); }, hc],
      ['week', 2, 'This week', S.week.length, '', huPerDay(S.week.length, 7) + ' a working day', 'Submitted in the last 7 days', '', function () { return byHunt(S.week); }, hc],
      ['month', 2, 'This month', S.month.length, '', huPerDay(S.month.length, 30) + ' a working day', 'Submitted in the last 30 days', '', function () { return byHunt(S.month); }, hc]
    ];
    var kpi = function (k) {
      var color = k[4] === 'goldtext' ? ' goldtext' : '', style = (k[4] && k[4] !== 'goldtext') ? ' style="color:' + k[4] + '"' : '';
      return '<button type="button" class="hu-kpi' + (HU_PULSE.drill === k[0] ? ' on' : '') + '" data-hu-kpi="' + k[0] + '">' +
        '<span class="k">' + k[2] + '</span><b class="num' + color + '"' + style + '>' + k[3] + '</b><span class="sub">' + (k[5] || '') + '</span>' +
        '<span class="arrow">' + (HU_PULSE.drill === k[0] ? '\u25B2' : '\u25BC') + '</span></button>';
    };
    var drillHtml = function (row) {
      var k = null; K.forEach(function (x) { if (x[0] === HU_PULSE.drill && x[1] === row) { k = x; } });
      if (!k) { return ''; }
      return '<div class="hu-drill" id="huDrill"><div class="hu-drill-h"><b>' + k[6] + '</b><span>' + k[3] + (k[7] ? ' · ' + k[7] : '') + '</span>' +
        '<button type="button" class="x" data-hu-kpi="' + k[0] + '">Close \u00d7</button></div>' + huDrillRows(k[8](), k[9]) + '</div>';
    };
    var h = '<div class="hu-krow">Pipeline <span>from approval to listed</span></div>' +
      '<div class="hu-kpis">' + K.filter(function (k) { return k[1] === 1; }).map(kpi).join('') + '</div>' + drillHtml(1) +
      '<div class="hu-krow">Decisions &amp; submissions <span>last 7 days · PKT days</span></div>' +
      '<div class="hu-kpis">' + K.filter(function (k) { return k[1] === 2; }).map(kpi).join('') + '</div>' + drillHtml(2);

    /* per hunter — Product Hunters only; a row filters the queue below to that person */
    var names = Object.keys(per).filter(function (n) { return per[n].isH; })
      .sort(function (a, b) { return per[b].pending - per[a].pending || per[b].sub7 - per[a].sub7; });
    var othersTxt = Object.keys(others).sort().map(function (n) { return esc(n) + ' ' + others[n]; }).join(' · ');
    h += '<div class="hu-krow" style="margin-top:16px">Per hunter <span>' +
      (HU_PULSE.staff ? 'Product Hunters from the staff registry · press a row to see only their products in the queue · press a heading to sort by it' : (HU_PULSE.staffErr ? 'staff registry not readable — showing everyone' : 'reading the staff registry…')) + '</span></div>';
    if (!names.length) {
      h += '<div class="hu-hint" style="margin-top:0">No hunter has anything on record' + (HU_PULSE.staff && !HU_PULSE.staff.length ? ' — nobody holds the Product Hunter role' : '') + '.</div>';
    } else {
      h += '<div class="scroll"><table class="ir-tbl" style="min-width:680px"><thead><tr>' +
        '<th style="text-align:left">Hunter</th><th>Pending now</th><th>In revision</th><th>Approved · 7d</th><th>Rejected · 7d</th><th>Submitted · 7d</th>' +
        '<th title="products this hunter put on the portal since the 1st of ' + esc(monthName) + ' — every one they submitted, whatever was decided about it afterwards">Uploaded · ' + esc(monthName) + '</th>' +
        '<th title="the last 30 days as an average per WORKING day — Sundays are not counted, because nobody works them. The 30-day total and the days divided by sit on each figure">30 d · a working day</th>' +
        '<th style="text-align:left">Waiting longest since</th></tr></thead><tbody>' +
        names.map(function (n) {
          var p = per[n], on = HU_QF.hunter && HU_QF.hunter === p.key;
          return '<tr class="hu-hrow' + (on ? ' on' : '') + '" data-hu-hunter="' + huAttr(p.key) + '" title="Show only ' + huAttr(n) + '\u2019s products in the queue">' +
            '<td style="text-align:left"><b>' + esc(n) + '</b>' + (on ? '<small style="color:var(--gold-a)">filtering the queue \u00b7 press again to clear</small>' : '') + '</td>' +
            '<td class="num">' + (p.pending ? '<b style="color:var(--gold-a)">' + p.pending + '</b>' : '0') + '</td>' +
            '<td class="num"' + (p.revision ? ' style="color:var(--warn);font-weight:800"' : '') + '>' + p.revision + '</td>' +
            '<td class="num" style="color:var(--ok)">' + p.approved7 + '</td>' +
            '<td class="num"' + (p.rejected7 ? ' style="color:var(--bad);font-weight:800"' : '') + '>' + p.rejected7 + '</td>' +
            '<td class="num">' + p.sub7 + '</td>' +
            '<td class="num">' + (p.subMonth ? '<b style="color:var(--gold-a)">' + p.subMonth + '</b>' : '0') + '</td>' +
            '<td class="num" title="' + p.sub30 + ' in the last 30 days \u00f7 ' + huWorkDays(30) + ' working days (Sundays not counted)">' + huPerDay(p.sub30) + '</td>' +
            '<td style="text-align:left;font-size:11.5px;color:var(--text-3)">' + (p.oldest ? esc(fmtPkt(p.oldest, true) || p.oldest) : '—') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    if (othersTxt) {
      h += '<div class="hu-hint">Pending hunts from people outside the hunter role — counted in the boxes, not in this table: ' + othersTxt + '.</div>';
    }
    box.innerHTML = h;

    box.querySelectorAll('[data-hu-kpi]').forEach(function (b) {
      b.onclick = function () {
        var k = this.getAttribute('data-hu-kpi');
        HU_PULSE.drill = HU_PULSE.drill === k ? '' : k;
        huPaintPulse();
        var d = huEl('huDrill');
        if (d && HU_PULSE.drill) { try { d.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {} }
      };
    });
    box.querySelectorAll('[data-hu-jump]').forEach(function (r) {
      r.onclick = function () { huJumpTo(this.getAttribute('data-hu-jump')); };
    });
    box.querySelectorAll('[data-hu-hunter]').forEach(function (r) {
      r.onclick = function () {
        var k = this.getAttribute('data-hu-hunter');
        HU_QF.hunter = HU_QF.hunter === k ? '' : k;
        huLoadQueue();
        huPaintPulse();
        var q = huQBox();
        if (HU_QF.hunter && q) { try { q.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
      };
    });
  }

  /* a drill row → its card in the queue below (clearing filters that would hide it) */
  function huJumpTo(id) {
    var q = huQBox();
    if (!q || !id) { return; }
    var find = function () { return q.querySelector('[data-hunt-id="' + id.replace(/"/g, '') + '"]'); };
    var el = find();
    if (!el) { HU_QN = 1e6; huLoadQueue(); el = find(); }
    if (!el) { HU_QF = { day: '', hunter: '', q: '' }; HU_QK = 'all'; huLoadQueue(); el = find(); }
    if (!el) { toast('That product is on the Revision returns desk.'); location.hash = 'huntRevised'; return; }
    try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { el.scrollIntoView(); }
    el.classList.add('hu-lit'); el.classList.remove('hu-fade');
    setTimeout(function () { el.classList.add('hu-fade'); }, 1600);
    setTimeout(function () { el.classList.remove('hu-lit', 'hu-fade'); }, 3000);
  }

  /* R7-5: the decision records — every decided row from the same 'all' fetch the pulse uses. */
  var HU_RECORDS = [];

  function huPaintRecords(query) {
    var box = huEl('huQRecords');
    if (!box) { return; }
    var q = huStr(query).toLowerCase();
    var rows = HU_RECORDS.filter(function (r) {
      if (!q) { return true; }
      return (huStr(r['Title']) + ' ' + huStr(r.hunter_name) + ' ' + huStr(r.hunter_email) + ' ' +
        huStr(r['Comments']) + ' ' + huStr(r['Account Selected']) + ' ' + huStr(r.hunt_id))
        .toLowerCase().indexOf(q) >= 0;
    });
    if (!rows.length) {
      box.innerHTML = '<div class="hu-hint" style="margin-top:0">' +
        (q ? 'No decision matches that search.' : 'No hunt has been decided yet.') + '</div>';
      return;
    }
    var cap = 250, shown = rows.slice(0, cap);
    box.innerHTML = '<div class="scroll"><table class="ir-tbl" style="min-width:760px"><thead><tr>' +
      '<th style="text-align:left">Decision</th><th style="text-align:left">Product</th>' +
      '<th style="text-align:left">Hunter</th><th style="text-align:left">Account</th>' +
      '<th style="text-align:left">Reason / comment</th><th style="text-align:left">Submitted</th></tr></thead><tbody>' +
      shown.map(function (r) {
        var c = huStr(r['Comments']);
        return '<tr><td style="text-align:left;white-space:nowrap">' + huPill(r) + '</td>' +
          '<td style="text-align:left;max-width:230px"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' +
            huAttr(huStr(r['Title'])) + '">' + esc(huStr(r['Title']) || huStr(r.hunt_id)) + '</div>' +
            '<span class="mono" style="font-size:10.5px;color:var(--text-3)">' + esc(huStr(r.hunt_id)) + '</span></td>' +
          '<td style="text-align:left">' + esc(huStr(r.hunter_name) || huStr(r.hunter_email)) + '</td>' +
          '<td style="text-align:left">' + esc(huStr(r['Account Selected']) || '—') + '</td>' +
          '<td style="text-align:left;max-width:280px;font-size:12px" title="' + huAttr(c) + '">' +
            esc(c ? (c.length > 140 ? c.slice(0, 140) + '…' : c) : '—') + '</td>' +
          '<td style="text-align:left;white-space:nowrap;font-size:11.5px;color:var(--text-3)">' +
            esc(fmtPkt(r.ts, true) || huStr(r['Date Added']) || '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      (rows.length > cap ? '<div class="hu-hint">Showing the newest ' + cap + ' of ' + rows.length + ' — search to narrow.</div>' : '');
  }

  /** One fetch used by the screen, the sign-in warm-up and the badge alike, so the queue is
      already in hand when the screen opens. Painting a cached queue is safe on a DECISION screen
      only because every decision is re-validated by the server against the current row — acting
      on a card that has since been decided returns a readable error, never a second write — and
      the fresh answer replaces the cards within a few seconds anyway. */
  function huFetchQueue() {
    return api('huntQueue').then(function (d) {
      if (typeof cacheWrite === 'function') { cacheWrite('huntQueue', {}, d); }
      return d;
    });
  }

  /* Owner 26 Aug: hunt approvals split by item type. Two trays — Seasonal and Consistent — plus
     an All view, driven by the 'Seasonal' value the hunter chose at submit. The tab is remembered
     across refreshes so a reviewer working the Consistent tray is not thrown back to All every
     20 seconds. Anything with no type yet (older rows) shows under 'Unsorted' so it is never lost. */
  var HU_QK = 'all';
  /* 21 Dec 2026 (owner: "clicks don't work, the portal is pathetically slow"): drawing all 165 cards froze the
     page 1.5-3 s on every tray click, and a click made during the freeze was lost. Cards now come 30 at a time
     (Show more adds 30), and only the cards on screen ask the engine for their scorecards. */
  var HU_QN = 30, HU_QSIG = '';
  function huKindOf(rec) {
    var v = huStr(rec['Seasonal']).toLowerCase();
    if (v.indexOf('season') >= 0) { return 'Seasonal'; }
    if (v.indexOf('dup') >= 0) { return 'Duplicated'; }
    if (v.indexOf('consist') >= 0 || v.indexOf('new') >= 0) { return 'Consistent'; }
    return 'Unsorted';
  }
  function huKindLabel(k) {
    if (k === 'Consistent') { return 'New (Consistent)'; }
    return k + ' items';
  }
  /* Owner (9 Sept): "make a separate page for revisions here" — the decision desk splits in two.
     A hunt that was sent back and then REVISED comes back carrying the "(revised ...)" marker
     actionReviseHunt_ stamps into Comments; those land on the Revision returns page, fresh
     submissions stay on Hunt approvals. Same cards, same decisions — one queue fetch feeds both. */
  function huIsReturned(rec) { return /\(revised /i.test(huStr(rec['Comments'] || '')); }
  function huQBox() { return huEl('huQBody') || huEl('huRvBody'); }
  function huQMode(box) { return box && box.id === 'huRvBody' ? 'returned' : 'fresh'; }
  function huQDrop(box) {
    var key = huQMode(box) === 'returned' ? 'huntRevised' : 'huntQueue';
    huCount(key, Math.max(0, ((STATE.counts && STATE.counts[key]) || 1) - 1));
  }

  /* Owner (13 Nov): "I want to see option to select product from any day. Today, Yesterday,
     3 days, 4 days, 5days, 7day, 30 days. I also want to select any hunter name to just see his
     product, Third thing I want a search bar where I put main keywords related products appears."
     Three filters on the decision desk, all client-side over the queue already fetched, combining
     with each other and with the item-type chips. The chips keep their totals. Nothing is filtered
     until he picks something — the default is the queue as it was. */
  var HU_QF = { day: '', hunter: '', q: '' };
  var HU_QDAYS = [['', 'Any day'], ['today', 'Today'], ['yesterday', 'Yesterday'], ['3', '3 days'],
    ['4', '4 days'], ['5', '5 days'], ['7', '7 days'], ['30', '30 days']];
  /** the hunt's submission day in PKT — the same date the card prints ("31 Oct, 05:22 pm") */
  function huQPktDay(rec) {
    var ms = Date.parse(huStr(rec.ts) || '') || Date.parse(huStr(rec['Date Added']) || '') || 0;
    if (!ms) { return ''; }
    return new Date(ms + 5 * 3600000).toISOString().slice(0, 10);
  }
  function huQDayShift(n) { return new Date(Date.now() + 5 * 3600000 - n * 86400000).toISOString().slice(0, 10); }
  function huQDayOk(rec) {
    var f = HU_QF.day;
    if (!f) { return true; }
    var d = huQPktDay(rec);
    if (!d) { return false; }
    if (f === 'today') { return d === huQDayShift(0); }
    if (f === 'yesterday') { return d === huQDayShift(1); }
    return d >= huQDayShift(Number(f) - 1);   // "N days" = the last N days including today
  }
  function huQHunterKey(rec) { return huStr(rec.hunter_email).toLowerCase() || huStr(rec.hunter_name).toLowerCase(); }
  function huQHunterOk(rec) { return !HU_QF.hunter || huQHunterKey(rec) === HU_QF.hunter; }
  /** every typed word must appear in the title or one of the evidence link cells */
  function huQWords() { return huStr(HU_QF.q).toLowerCase().split(/\s+/).filter(Boolean); }
  function huQTextOk(rec, words) {
    if (!words.length) { return true; }
    var hay = huStr(rec['Title']).toLowerCase() + ' ' + HU_EVIDENCE.map(function (c) { return huStr(rec[c]).toLowerCase(); }).join(' ');
    for (var i = 0; i < words.length; i++) { if (hay.indexOf(words[i]) < 0) { return false; } }
    return true;
  }
  function huQFilterRow(all) {
    var seen = {}, hunters = [];
    all.forEach(function (r) {
      var k = huQHunterKey(r);
      if (!k || seen[k]) { return; }
      seen[k] = true; hunters.push({ key: k, name: huStr(r.hunter_name) || huStr(r.hunter_email) || k });
    });
    hunters.sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
    if (HU_QF.hunter && !seen[HU_QF.hunter]) { hunters.push({ key: HU_QF.hunter, name: HU_QF.hunter }); }
    var sel = 'padding:7px 11px;font-size:12.5px;width:auto;min-width:130px';
    return '<div class="hu-qfilters" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center">' +
      '<select class="hu-sel" id="huQDay" title="Submitted on — PKT, the date on the card" style="' + sel + '">' +
        HU_QDAYS.map(function (o) { return '<option value="' + huAttr(o[0]) + '"' + (HU_QF.day === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') +
      '</select>' +
      '<select class="hu-sel" id="huQHunter" title="Only this hunter\u2019s products" style="' + sel + '">' +
        '<option value="">All hunters</option>' +
        hunters.map(function (h) { return '<option value="' + huAttr(h.key) + '"' + (HU_QF.hunter === h.key ? ' selected' : '') + '>' + esc(h.name) + '</option>'; }).join('') +
      '</select>' +
      '<input class="hu-in" id="huQFind" placeholder="Search main keywords — title and links" value="' + huAttr(HU_QF.q) + '" ' +
        'style="padding:7px 11px;font-size:12.5px;width:min(340px,100%);flex:1 1 200px">' +
      ((HU_QF.day || HU_QF.hunter || huStr(HU_QF.q)) ? '<button class="minibtn" id="huQClear" type="button">Clear filters</button>' : '') +
    '</div>';
  }
  function huPaintQueue(box, d) {
    var mode = huQMode(box);
    var every = (d && d.hunts) || [];
    var returned = every.filter(huIsReturned);
    var fresh = every.filter(function (r) { return !huIsReturned(r); });
    var all = mode === 'returned' ? returned : fresh;
    var types = (d && d.advertising_types && d.advertising_types.length) ? d.advertising_types : HU_ADV_TYPES;
    var can = !!(d && d.can_decide);
    huCount('huntQueue', fresh.length);
    huCount('huntRevised', returned.length);

    var counts = { all: all.length, Seasonal: 0, Consistent: 0, Duplicated: 0, Unsorted: 0 };
    all.forEach(function (r) { counts[huKindOf(r)]++; });
    var tabDefs = [['all', 'All']];
    (d && d.hunt_kinds && d.hunt_kinds.length ? d.hunt_kinds : ['Seasonal', 'Consistent', 'Duplicated']).forEach(function (k) { tabDefs.push([k, huKindLabel(k)]); });
    if (counts.Unsorted) { tabDefs.push(['Unsorted', 'Unsorted']); }
    if (['all', 'Seasonal', 'Consistent', 'Duplicated', 'Unsorted'].indexOf(HU_QK) < 0) { HU_QK = 'all'; }

    var approvedChip = (d && d.approved_today !== undefined)
      ? '<span class="pill hu-ok" style="margin-left:auto" title="listing tasks born from today\u2019s approvals">Approved today: ' + Number(d.approved_today) + '</span>'
      : '';
    var tabs = '<div class="hu-qtabs" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center">' + approvedChip.replace('margin-left:auto', 'order:99;margin-left:auto') +
      tabDefs.map(function (t) {
        var n = counts[t[0]] || 0;
        return '<button class="hu-qtab' + (HU_QK === t[0] ? ' on' : '') + '" data-qk="' + huAttr(t[0]) + '"' +
          ' style="padding:7px 13px;border-radius:9px;border:1px solid var(--gold-line' + (HU_QK === t[0] ? '-hi' : '') +
          ');background:var(--panel' + (HU_QK === t[0] ? '-2' : '') + ');color:var(--text);font:inherit;font-weight:800;font-size:12.5px;cursor:pointer">' +
          esc(t[1]) + ' <b style="color:var(--gold-a)">' + n + '</b></button>';
      }).join('') +
      /* the two desks point at each other, with live counts — navigate by hash ONLY (one render) */
      (mode === 'fresh'
        ? (returned.length ? '<button class="hu-qtab" data-qgo="huntRevised" style="padding:7px 13px;border-radius:9px;border:1px solid var(--warn);background:var(--panel);color:var(--warn);font:inherit;font-weight:800;font-size:12.5px;cursor:pointer">&#8617; Revision returns <b>' + returned.length + '</b></button>' : '')
        : '<button class="hu-qtab" data-qgo="huntQueue" style="padding:7px 13px;border-radius:9px;border:1px solid var(--gold-line);background:var(--panel);color:var(--text-2);font:inherit;font-weight:800;font-size:12.5px;cursor:pointer">&#8592; Fresh submissions <b style="color:var(--gold-a)">' + fresh.length + '</b></button>') +
      '</div>';

    var tray = HU_QK === 'all' ? all : all.filter(function (r) { return huKindOf(r) === HU_QK; });
    var words = huQWords();
    var hunts = tray.filter(function (r) { return !huDecQueued(huStr(r.hunt_id)) && huQDayOk(r) && huQHunterOk(r) && huQTextOk(r, words); });
    var filtered = hunts.length !== tray.length;

    var body;
    if (!all.length) {
      body = mode === 'returned'
        ? '<div class="hu-empty">No revised hunt is waiting.<span>When a hunter fixes a sent-back hunt, it lands here for the re-decision.</span></div>'
        : '<div class="hu-empty">No new hunt is waiting on a decision.<span>The hunters are clear — new submissions land here straight away.</span></div>';
    } else if (!tray.length) {
      body = '<div class="hu-hint" style="margin-top:0">Nothing in the ' + esc(HU_QK === 'all' ? 'queue' : HU_QK + ' tray') + ' right now.</div>';
    } else if (!hunts.length) {
      body = '<div class="hu-hint" style="margin-top:0">No product matches these filters — ' + tray.length + ' in the ' + esc(HU_QK === 'all' ? 'queue' : HU_QK + ' tray') + '.</div>';
    } else {
      body = (filtered ? '<div class="hu-hint" style="margin-top:0;margin-bottom:10px">Showing ' + hunts.length + ' of ' + tray.length + '</div>' : '') +
        (can ? '' : '<div class="hu-hint" style="margin-top:0;margin-bottom:12px">' +
          'View only — hunted products are approved by Management and the Front Head of Operations.</div>') +
        hunts.slice(0, HU_QN).map(function (rec) { return huQueueCard(rec, types, can); }).join('') +
        (hunts.length > HU_QN ? '<div style="text-align:center;margin:6px 0 4px"><button class="btn-gold" id="huQMore" type="button">Show ' + Math.min(30, hunts.length - HU_QN) + ' more · ' + (hunts.length - HU_QN) + ' not shown yet</button></div>' : '');
    }
    /* the tabs row always shows on the returned desk (it carries the way back), and on the fresh
       desk whenever there is anything to show or to point at */
    var typing = document.activeElement && document.activeElement.id === 'huQFind';
    box.innerHTML = ((all.length || mode === 'returned' || returned.length) ? tabs : '') + (all.length ? huQFilterRow(all) : '') + '<div id="huDecQStrip">' + huDecQStripHtml() + '</div>' + body;
    box.querySelectorAll('[data-qk]').forEach(function (b) {
      b.onclick = function () { HU_QK = this.getAttribute('data-qk'); HU_QN = 30; huPaintQueue(box, d); };
    });
    var fDay = huEl('huQDay'), fHunter = huEl('huQHunter'), fFind = huEl('huQFind'), fClear = huEl('huQClear');
    if (fDay) { fDay.onchange = function () { HU_QF.day = this.value; HU_QN = 30; huPaintQueue(box, d); }; }
    if (fHunter) { fHunter.onchange = function () { HU_QF.hunter = this.value; HU_QN = 30; huPaintQueue(box, d); }; }
    if (fFind) {
      /* typing waits 200 ms after the last key before redrawing, so each letter is not a full repaint */
      fFind.oninput = function () { HU_QF.q = this.value; HU_QN = 30; clearTimeout(HU_QFT); HU_QFT = setTimeout(function () { huPaintQueue(box, d); }, 200); };
      /* the list repaints on every keystroke (and on the auto-refresh) — keep the caret where it was */
      if (typing) { fFind.focus(); try { fFind.setSelectionRange(fFind.value.length, fFind.value.length); } catch (e) {} }
    }
    if (fClear) { fClear.onclick = function () { HU_QF = { day: '', hunter: '', q: '' }; HU_QN = 30; huPaintQueue(box, d); }; }
    var fMore = huEl('huQMore');
    if (fMore) { fMore.onclick = function () { HU_QN += 30; huPaintQueue(box, d); }; }
    box.querySelectorAll('[data-qgo]').forEach(function (b) {
      b.onclick = function () { location.hash = b.getAttribute('data-qgo'); };
    });
    if (can && hunts.length) { huWireQueue(box); }
    if (hunts.length) { huScorecards(box, hunts.slice(0, HU_QN)); }
  }
  var HU_QFT = null;

  /* 19 Dec 2026 (Hunting intelligence): one engine call scores every card on view — the hunt's price, source
     price and competitor count on the house criteria, and the prime eBay competitor read live (sold count,
     pace, listing age, seller feedback). A card whose hunt is not on the engine yet simply shows nothing. */
  var HU_SC_CACHE = {};
  function huScorecards(box, hunts) {
    var ids = hunts.map(function (r) { return huStr(r.hunt_id); }).filter(Boolean).slice(0, 160);
    var paint = function (cards) {
      ids.forEach(function (id) {
        var el = box.querySelector('.hu-sc[data-hisc="' + id + '"]'), c = cards[id];
        if (!el || !c) { return; }
        var cls = c.score >= 70 ? 'var(--ok)' : c.score >= 50 ? 'var(--gold-a)' : 'var(--bad)';
        var p = c.prime || null;
        var pace = p ? (Number(p.vel7) >= 0 ? Number(p.vel7).toFixed(1) + '/day' : (Number(p.vel_all) >= 0 ? Number(p.vel_all).toFixed(2) + '/day since listed' : '')) : '';
        var age = p && p.created ? Math.round((Date.now() - Date.parse(p.created)) / 86400000) : null;
        el.innerHTML = huPvNote(c.viol) + '<div class="hu-box" style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap">' +
          '<div style="text-align:center;min-width:64px"><span style="display:inline-grid;place-items:center;width:46px;height:46px;border-radius:50%;border:2px solid ' + cls + ';color:' + cls + ';font-weight:900;font-size:15px">' + c.score + '</span><div class="k" style="margin:4px 0 0">Opportunity</div></div>' +
          '<div style="flex:1;min-width:240px"><div class="k">Scorecard · ' + esc(c.parts && c.parts[0] ? 'house General criteria' : '') + '</div>' +
            '<div class="hu-lg" style="margin-top:4px">' +
              '<div class="hu-lr"><span class="k">Profit after fees + ads</span><span class="num" style="font-weight:800;color:' + (c.profit >= 3 ? 'var(--ok)' : c.profit > 0 ? 'var(--warn)' : 'var(--bad)') + '">£' + Number(c.profit).toFixed(2) + '</span> <span class="hu-hint" style="margin:0;display:inline">fees £' + Number(c.fees).toFixed(2) + ' · ads £' + Number(c.ad_cost).toFixed(2) + ' · cost £' + Number(c.cost).toFixed(2) + ' (' + esc(c.cost_src) + ')</span></div>' +
              (p && p.status === 'ended' ? '<div class="hu-lr"><span class="k">Prime competitor on eBay</span><span style="color:var(--warn);font-weight:700">listing has ended</span></div>' :
               p && !p.error ? '<div class="hu-lr"><span class="k">Prime competitor on eBay</span>' + (Number(p.sold) >= 0 ? '<b>' + p.sold + ' sold</b>' : 'sold count pending') + (pace ? ' · ' + esc(pace) : '') + (age != null ? ' · listed ' + age + ' d ago' : '') + (Number(p.qty_avail) >= 0 ? ' · ' + p.qty_avail + ' left' : '') + (Number(p.seller_fb) >= 0 ? ' · seller ' + p.seller_fb + '%' : '') + '</div>' : (p && p.error ? '<div class="hu-lr"><span class="k">Prime competitor</span><span class="hu-hint" style="margin:0;display:inline">could not be read: ' + esc(p.error) + '</span></div>' : '<div class="hu-lr"><span class="k">Prime competitor</span><span class="hu-hint" style="margin:0;display:inline">no eBay item id in the Prime eBay Link</span></div>')) +
              (c.our_match ? '<div class="hu-lr"><span class="k" style="color:var(--bad)">We already sell this</span>' + esc(c.our_match.account || '') + ' · <a class="hu-link" href="https://www.ebay.co.uk/itm/' + huAttr(c.our_match.item_id) + '" target="_blank" rel="noopener noreferrer">' + esc(c.our_match.item_id) + '</a>' + (c.our_match.d28 ? ' · ' + c.our_match.d28 + ' sold/28d' : '') + '</div>' : '') +
              ((c.fleet_matches || []).length ? '<div class="hu-lr"><span class="k">Fleet already sources</span>' + c.fleet_matches.slice(0, 2).map(function (m) { return '<a class="hu-link" href="' + huAttr(m.url) + '" target="_blank" rel="noopener noreferrer">' + esc((m.account || 'hunt ' + m.hunt_id) + ' link ' + m.slot) + '</a>' + (m.price ? ' ' + esc(m.price) : ''); }).join(' · ') + '</div>' : '') +
            '</div>' +
            ((c.gates || []).length ? '<div class="hu-hint" style="color:var(--warn);margin-top:6px">Flags: ' + esc(c.gates.join(' · ')) + '</div>' : '') +
            '<div class="hu-hint" style="margin-top:4px">' + (c.parts || []).map(function (q) { return esc(q.label) + ' ' + Number(q.pts).toFixed(0) + '/' + q.max; }).join(' · ') + ' · <a class="hu-link" href="#huntIntel">Opportunities on the Hunting page</a></div>' +
          '</div></div>';
      });
    };
    var need = ids.filter(function (id) { return (!HU_SC_CACHE[id] || Date.now() - HU_SC_CACHE[id].at > 600000) && !HU_SC_BUSY[id]; });
    var have = {}; ids.forEach(function (id) { if (HU_SC_CACHE[id]) { have[id] = HU_SC_CACHE[id].c; } });
    paint(have);
    if (!need.length) { return; }
    /* eight hunts per call, one call at a time, painted as each lands: a live eBay read costs ~1.5 s and the
       engine allows six per call, so sixty at once outran the page's patience (first live test, 19 Dec) */
    var chunks = []; for (var i = 0; i < need.length; i += 8) { chunks.push(need.slice(i, i + 8)); }
    need.forEach(function (id) { HU_SC_BUSY[id] = 1; });
    var run = function (k) {
      if (k >= chunks.length) { return; }
      api('hiScorecards', { hunt_ids: chunks[k] }).then(function (d) {
        var cards = (d && d.cards) || {};
        Object.keys(cards).forEach(function (id) { HU_SC_CACHE[id] = { at: Date.now(), c: cards[id] }; });
        chunks[k].forEach(function (id) { delete HU_SC_BUSY[id]; });
        paint(cards); run(k + 1);
      }).catch(function () { chunks[k].forEach(function (id) { delete HU_SC_BUSY[id]; }); run(k + 1); });
    };
    run(0);
  }
  var HU_SC_BUSY = {};

  function huLoadQueue() {
    var box = huQBox();
    if (!box) { return; }
    var had = (typeof cacheRead === 'function') ? cacheRead('huntQueue', {}) : null;
    if (had) { try { huPaintQueue(box, had); HU_QSIG = JSON.stringify(had); } catch (e) { had = null; } }
    huFetchQueue().then(function (d) {
      var b2 = huQBox();
      /* the fresh answer is usually the cached one: repainting it anyway threw away any click made meanwhile */
      var sig = ''; try { sig = JSON.stringify(d); } catch (e) {}
      if (b2 && had && sig && sig === HU_QSIG && b2.querySelector('.hu-item, .hu-empty, .hu-hint')) { return; }
      HU_QSIG = sig;
      if (b2) { huPaintQueue(b2, d); }
    }).catch(function (e) {
      if (had) { toast('Showing the last queue — could not refresh just now.'); return; }
      box.innerHTML = '<div class="hu-empty">The queue could not be loaded just now.<span>' + esc(e.message) + '</span>' +
        '<button class="minibtn" id="huQRetry" style="margin-top:10px">Try again</button></div>';
      var r = huEl('huQRetry'); if (r) { r.onclick = huLoadQueue; }
    });
  }

  function huQueueCard(rec, types, can) {
    var id = huStr(rec.hunt_id);
    var desc = huStr(rec['DESCRIPTION']);
    var note = huNote(rec['Comment']);
    var cat = huStr(rec['Category']);
    var seasonal = huStr(rec['Seasonal']);
    var adv = huStr(rec['CPC Selling Chance']);
    /* Our Profit / ROI are absent from this payload for any role the server strips (RL-4), so both
       rows render only when the fields actually arrived. */
    var hasProfit = Object.prototype.hasOwnProperty.call(rec, 'Our Profit');

    var came = huIsReturned(rec);
    return '<div class="hu-item" data-hunt-id="' + huAttr(id) + '">' +
      '<div class="hu-h"><span class="hu-t">' + esc(huStr(rec['Title']) || id) + '</span>' +
        (came ? '<span class="pill hu-wait" style="border-color:var(--warn);color:var(--warn)">&#8617; Revised — decide again</span>'
              : '<span class="pill hu-wait">Awaiting review</span>') + '</div>' +
      /* what was asked for, and when it came back — the Comments trail carries both */
      (came ? '<div class="hu-box" style="border-color:var(--warn)"><div class="k" style="color:var(--warn)">Revision trail</div><div class="hu-txt">' + esc(huStr(rec['Comments'])) + '</div></div>' : '') +
      '<div class="hu-meta"><span class="mono">' + esc(id) + '</span> · ' +
        esc(huStr(rec.hunter_name) || huStr(rec.hunter_email)) + ' · submitted ' +
        esc(fmtPkt(rec.ts, true) || huStr(rec['Date Added'])) + '</div>' +
      /* 25 Dec 2026: the hunter's own words come first; the violation judgement lands with the scorecard */
      (note.own ? '<div class="hu-box" style="border-color:var(--gold-a)"><div class="k" style="color:var(--gold-a)">Hunter\u2019s suggestions</div><div class="hu-txt">' + esc(note.own) + '</div></div>' : '') +
      (note.lister ? '<div class="hu-box"><div class="k">Note for the lister</div><div class="hu-txt">' + esc(note.lister) + '</div></div>' : '') +

      huFlags(rec.criteria_flags) +
      huCpcSuggestHtml(rec['TOP THREE SALES']) +
      /* 19 Dec 2026: the Hunting-intelligence scorecard — the hunt's own numbers scored on the house criteria,
         plus the prime competitor read live from eBay (sold count, pace, age). Filled after the paint, in one call. */
      '<div class="hu-sc" data-hisc="' + huAttr(id) + '"></div>' +

      '<div class="hu-box"><div class="k">Evidence</div><div class="hu-lg">' +
        HU_EVIDENCE.map(function (c) {
          return '<div class="hu-lr"><span class="k">' + esc(c) + '</span>' + huLinkOrText(rec[c]) + '</div>';
        }).join('') +
      '</div></div>' +

      '<div class="hu-lg">' +
        HU_NUMBERS.map(function (c) {
          var v = (c === 'Source Price' || c === 'E-Bey Caluclator + £4') ? huCellMoney(rec[c]) : huCell(rec[c]);
          return '<div class="hu-lr"><span class="k">' + esc(c) + '</span>' + v + '</div>';
        }).join('') +
        (hasProfit ? '<div class="hu-lr"><span class="k">Our Profit</span>' + huCellMoney(rec['Our Profit']) + '</div>' +
          '<div class="hu-lr"><span class="k">ROI</span>' + huCellRoi(rec['ROI']) + '</div>' : '') +
        (seasonal ? '<div class="hu-lr"><span class="k">Seasonal</span>' + huCell(seasonal) + '</div>' : '') +
        (adv ? '<div class="hu-lr"><span class="k">CPC Selling Chance</span>' + huCell(adv) + '</div>' : '') +
      '</div>' +

      (cat ? '<div class="hu-box"><div class="k">Category</div><div class="hu-txt">' + esc(cat) + '</div></div>' : '') +
      (desc ? '<div class="hu-box"><div class="k">DESCRIPTION</div><div class="hu-txt">' + esc(desc) + '</div></div>' : '') +
      (note.sys ? '<div class="hu-box"><div class="k">Added by the portal</div><div class="hu-txt">' + esc(note.sys) + '</div></div>' : '') +

      (can ? huDecisionPanel(id, types, adv) : '') +
    '</div>';
  }

  /* 22 Oct (owner): approval and assignment are two steps. Approve is now a single button — the
     account, campaign type and lister are chosen later on the Approved archive (Send to listers).
     The comment box stays: it is required to reject or send back. */
  function huDecisionPanel(id, types, adv) {
    return '<div class="hu-dec">' +
      '<div class="hu-grid">' +
        '<div class="field hu-wide"><div class="hu-hint" style="margin-bottom:6px">Approving does not assign a lister — it moves the item to the <b>Approved archive</b>, where you pick the account, campaign type and lister and send it.</div></div>' +
        '<div class="field hu-wide"><label>Comment <span class="hu-req">required to reject or send back</span></label>' +
          /* R7-5: the chips below write straight into this box — tap to add, tap again to remove;
             anything typed by hand stays untouched. */
          '<div class="hu-rsn">' +
            '<button type="button" class="hu-rsnb bad" data-rsng="no" data-for="' + huAttr(id) + '">Not approving \u2014 reasons<i>\u25BE</i></button>' +
            '<button type="button" class="hu-rsnb rev" data-rsng="rev" data-for="' + huAttr(id) + '">Send back \u2014 what is required<i>\u25BE</i></button>' +
            '<span class="hu-hint" style="margin:0">tap to unfold \u00b7 tap a reason to add it to the comment, again to take it out</span></div>' +
          '<div class="hu-rsng" data-rsng-box="no" data-for="' + huAttr(id) + '"><div class="hu-chipk" style="color:var(--bad)">Not approving \u2014 tap the reasons</div>' +
            '<div class="hu-chips">' + HU_REJECT_REASONS.map(function (r) {
              return '<span class="hu-chip" data-rsn="' + huAttr(r) + '" data-for="' + huAttr(id) + '" data-grp="no">' + esc(r) + '</span>';
            }).join('') + '</div></div>' +
          '<div class="hu-rsng" data-rsng-box="rev" data-for="' + huAttr(id) + '"><div class="hu-chipk" style="color:var(--warn)">Sending back \u2014 tap what more is required</div>' +
            '<div class="hu-chips">' + HU_REVISE_NEEDS.map(function (r) {
              return '<span class="hu-chip" data-rsn="' + huAttr(r) + '" data-for="' + huAttr(id) + '" data-grp="rev">' + esc(r) + '</span>';
            }).join('') + '</div></div>' +
          '<textarea class="hu-ta" data-cmt="' + huAttr(id) + '" style="margin-top:8px" placeholder="Why this item is not approved, what more is required, or anything the lister should know"></textarea></div>' +
      '</div>' +
      '<div class="hu-btns"><button class="btn-gold" data-hd="approve" data-id="' + huAttr(id) + '">Approve</button>' +
        '<button class="minibtn hu-revbtn" data-hd="revise" data-id="' + huAttr(id) + '">Send for revision</button>' +
        '<button class="minibtn" data-hd="reject" data-id="' + huAttr(id) + '">Not approved</button></div>' +
    '</div>';
  }

  /* the fold buttons carry how many of their reasons are in the comment */
  function huRsnCounts(box, id) {
    ['no', 'rev'].forEach(function (g) {
      var n = box.querySelectorAll('.hu-chip.on[data-for="' + id + '"][data-grp="' + g + '"]').length;
      var b = box.querySelector('.hu-rsnb[data-rsng="' + g + '"][data-for="' + id + '"]');
      if (!b) { return; }
      var old = b.querySelector('.n'); if (old) { old.remove(); }
      if (n) { var sp = document.createElement('span'); sp.className = 'n'; sp.textContent = n; b.appendChild(sp); }
    });
  }

  function huWireQueue(box) {
    var btns = box.querySelectorAll('button[data-hd]'), i;
    for (i = 0; i < btns.length; i++) {
      (function (b) {
        b.onclick = function () { huDecide(box, b.getAttribute('data-hd'), b.getAttribute('data-id'), b); };
      })(btns[i]);
    }
    var chips = box.querySelectorAll('.hu-chip[data-rsn]');
    for (i = 0; i < chips.length; i++) {
      (function (c) { c.onclick = function () { huChipToggle(box, c); huRsnCounts(box, c.getAttribute('data-for')); }; })(chips[i]);
    }
    var gb = box.querySelectorAll('.hu-rsnb[data-rsng]');
    for (i = 0; i < gb.length; i++) {
      (function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-for'), g = b.getAttribute('data-rsng');
          var open = !b.classList.contains('on');
          box.querySelectorAll('.hu-rsnb[data-for="' + id + '"]').forEach(function (x) { x.classList.toggle('on', open && x === b); });
          box.querySelectorAll('.hu-rsng[data-for="' + id + '"]').forEach(function (x) { x.classList.toggle('open', open && x.getAttribute('data-rsng-box') === g); });
        };
      })(gb[i]);
    }
    /* 18 Oct: as the approver picks a lister, the hint under the box says what that person is
       already holding — so the check happens at the moment of assigning, not afterwards. */
    var listers = box.querySelectorAll('input[data-lister]');
    for (i = 0; i < listers.length; i++) {
      (function (inp) {
        inp.oninput = function () { huListerHint(box, inp); };
        inp.onchange = function () { huListerHint(box, inp); };
      })(listers[i]);
    }
    huPaintListerHints(box);
  }

  /** A chip toggles its phrase in the card's comment box — '; '-joined, hand-typed text kept. */
  function huChipToggle(box, chip) {
    var cmt = huPick(box, 'data-cmt', chip.getAttribute('data-for'));
    if (!cmt) { return; }
    var phrase = chip.getAttribute('data-rsn') || '';
    var parts = huStr(cmt.value) ? cmt.value.split(/;\s*/).map(huStr).filter(Boolean) : [];
    var at = parts.indexOf(phrase);
    if (at >= 0) { parts.splice(at, 1); chip.classList.remove('on'); }
    else { parts.push(phrase); chip.classList.add('on'); }
    cmt.value = parts.join('; ');
  }

  function huDecide(box, act, id, btn) {
    var cmt = huPick(box, 'data-cmt', id);
    var comment = cmt ? huStr(cmt.value) : '';
    var payload = { hunt_id: id, comment: comment }, el;

    /* R7-5: the revision road — the hunt leaves this queue and lands back with the hunter,
       carrying exactly what is missing. Same optimistic shape as the other two decisions. */
    if (act === 'revise') {
      if (!comment) { toast('Say what more is required — tap the chips or type it.'); if (cmt) { cmt.focus(); } return; }
      payload.decision = HU_REVISION;
      huCardGone(box, id, 'Sent back for revision ✓');
      huDecQueueAdd(id, payload, 'the revision');
      return;
    }

    if (act === 'reject') {
      if (!comment) { toast('A comment is mandatory when a hunt is not approved.'); if (cmt) { cmt.focus(); } return; }
      payload.decision = HU_NOT_APPROVED;
      /* R7-1 (Hasib: "it feels like portal is sleeping… I need it on a micro second"):
         OPTIMISTIC — the card leaves the screen the moment the click lands; the server call
         runs behind it. A refusal brings the card back with the reason, nothing is lost. */
      huCardGone(box, id, 'Not approved ✓');
      huDecQueueAdd(id, payload, 'the rejection');
      return;
    }

    payload.decision = HU_APPROVED;
    /* 22 Oct: approve only — no account/lister/campaign here. The item moves to the Approved
       archive; it is sent to a lister from there. Optimistic: the card collapses now. */
    huCardGone(box, id, 'Approved ✓ — in the archive');
    huDecQueueAdd(id, payload, 'the approval');
  }

  /* 12 Dec 2026 (owner: "I press Approve ten times and everything comes back"). The backend's ledger
     showed why: ten decideHunt calls in a row refused with "the hunting sheet is busy" — Apps
     Script's one global lock was held by engine order-book writes and the signals scan — and each
     refusal brought the card straight back. Now a decision is (1) marked on the engine mirror the
     queue is read from, so the card stays gone whatever the sheet is doing, and (2) kept in a
     queue in this browser (localStorage, so a reload or a closed tab loses nothing) and retried
     with a backoff until the sheet takes it. "Already decided" is a landed retry. Only a real
     refusal (a conflict, a validation) unmarks the mirror and brings the card back with the
     reason. Same shape as the Send page's queue. */
  var HU_DECQ_KEY = 'm98m:hu:decq';
  var HU_DECQ_GIVE_UP_MS = 30 * 60000;
  var HU_DECQ_RETRYABLE = /busy|request failed|did not answer|still connecting|overloaded|timed? ?out|failed to fetch|network|load failed|abort|rate limit|too many|try again|finishing|navigated away/i;
  var HU_DECQ = null, HU_DECQ_BUSY = {}, HU_DECQ_TIMER = null;
  function huDecQ() {
    if (HU_DECQ) { return HU_DECQ; }
    try { var q = JSON.parse(localStorage.getItem(HU_DECQ_KEY) || '[]'); HU_DECQ = Array.isArray(q) ? q.filter(function (x) { return x && x.id && x.payload; }) : []; }
    catch (e) { HU_DECQ = []; }
    return HU_DECQ;
  }
  function huDecQWrite() { try { localStorage.setItem(HU_DECQ_KEY, JSON.stringify(huDecQ())); } catch (e) {} }
  function huDecQueued(id) { var q = huDecQ(); for (var i = 0; i < q.length; i++) { if (q[i].id === id) { return q[i]; } } return null; }
  function huDecQDrop(id) { HU_DECQ = huDecQ().filter(function (x) { return x.id !== id; }); delete HU_DECQ_BUSY[id]; huDecQWrite(); }
  function huDecQMark(id, decision, clear) {
    if (typeof engineCall !== 'function') { return Promise.resolve(); }
    return engineCall('huntDecideMark', clear ? { hunt_id: id, decision: decision, clear: true } : { hunt_id: id, decision: decision }, 8000).catch(function () {});
  }
  function huDecQueueAdd(id, payload, verb) {
    if (huDecQueued(id)) { return; }
    huDecQ().push({ id: id, payload: payload, verb: verb, since: Date.now(), tries: 0, last: '' });
    huDecQWrite();
    huDecQMark(id, payload.decision, false);
    huDecQRun();
  }
  function huDecQStripHtml() {
    var q = huDecQ(); if (!q.length) { return ''; }
    var late = q.filter(function (x) { return x.tries > 1; }).length;
    return '<div class="hu-hint" style="margin:0 0 10px;padding:8px 11px;border:1px solid var(--gold-line);border-radius:9px">' +
      '<b>' + q.length + '</b> decision' + (q.length === 1 ? '' : 's') + ' being saved to the sheet… ' +
      (late ? 'the sheet is busy, retrying (' + esc(q[0].last || 'no answer') + ')' : 'this takes a few seconds') + '</div>';
  }
  function huDecQPaintStrip() { var el = huEl('huDecQStrip'); if (el) { el.innerHTML = huDecQStripHtml(); } }
  function huDecQRun() {
    clearTimeout(HU_DECQ_TIMER); HU_DECQ_TIMER = null;
    var q = huDecQ();
    if (!q.length) { huDecQPaintStrip(); return; }
    if (typeof STATE === 'undefined' || !(STATE.idToken || STATE.session)) { HU_DECQ_TIMER = setTimeout(huDecQRun, 4000); return; }
    q.forEach(function (d) {
      if (HU_DECQ_BUSY[d.id]) { return; }
      if (d.nextAt && d.nextAt > Date.now()) { return; }
      HU_DECQ_BUSY[d.id] = true; d.tries += 1; d.nextAt = 0; huDecQWrite();
      var id = d.id, dec = d.payload.decision;
      api('decideHunt', d.payload).then(function () {
        delete HU_DECQ_BUSY[id];
        if (!huDecQueued(id)) { return; }
        huDecQDrop(id);
        huDecQDone(id, dec);
      }).catch(function (e) {
        delete HU_DECQ_BUSY[id];
        if (!huDecQueued(id)) { return; }
        var msg = String((e && e.message) || '');
        /* the sheet already carries this decision — a retry after a lost answer */
        if (/already/i.test(msg)) { huDecQDrop(id); huDecQDone(id, dec); return; }
        var busy = HU_DECQ_RETRYABLE.test(msg) || !msg;
        if (busy && Date.now() - (d.since || 0) < HU_DECQ_GIVE_UP_MS) {
          d.last = msg || 'no answer'; d.nextAt = Date.now() + Math.min(8000 * d.tries, 30000); huDecQWrite();
          huDecQPaintStrip();
          return;
        }
        /* a real refusal, or half an hour of busy: unmark, bring the card back, say why */
        huDecQDrop(id);
        huDecQMark(id, dec, true).then(function () { try { huLoadQueue(); } catch (x) {} });
        var box = huQBox(); if (box) { huCardBack(box, id); }
        toast('NOT done — ' + (msg || 'the sheet did not answer for half an hour') + ' · the card is back');
        huDecQPaintStrip();
      });
    });
    huDecQPaintStrip();
    var soonest = 0;
    huDecQ().forEach(function (d) { if (!HU_DECQ_BUSY[d.id] && d.nextAt && (!soonest || d.nextAt < soonest)) { soonest = d.nextAt; } });
    if (soonest) { HU_DECQ_TIMER = setTimeout(huDecQRun, Math.max(500, soonest - Date.now())); }
    else if (huDecQ().length) { HU_DECQ_TIMER = setTimeout(huDecQRun, 10000); }
  }
  function huDecQDone(id, dec) {
    var box = huQBox();
    if (dec === HU_APPROVED) {
      toast('Approved ✓ — open “Send to listers” to choose a lister and send it.');
      huCount('huntQueue', Math.max(0, ((STATE.counts && STATE.counts.huntQueue) || 1) - 1));
      huLoadPendSend();
    } else if (box) { huQDrop(box); }
    huLoadQueueStats();
    huDecQPaintStrip();
  }

  /* A slow/overloaded sheet usually still LANDS the decision (the backend treats a repeat of the
     same decision as idempotent), so on a timeout don't flash "request failed" and bounce the card
     back — keep it gone, say it's confirming, and reconcile against the reloaded queue: if it did
     not land, the hunt reappears there. Only a genuine refusal brings the card back. (owner,
     8 Sept — approvals hitting "request failed / backend overloaded".) */
  function huDecideCatch(box, id, e, verb) {
    /* 12 Dec: decisions ride huDecQRun now (retry until the sheet takes them); this is the plain
       refusal path, kept for any caller that still has a direct answer in hand. */
    huCardBack(box, id);
    toast('NOT done — ' + String((e && e.message) || '') + ' (' + verb + ')');
  }

  /** The optimistic pair: collapse a decided card instantly; resurrect it if the server says no. */
  function huCardGone(box, id, note) {
    var b = box.querySelector('button[data-hd][data-id="' + String(id).replace(/"/g, '') + '"]');
    var card = b ? b.closest('.hu-item') : null;
    if (!card) { return; }
    card.dataset.huGone = '1';
    card.style.transition = 'opacity .25s, max-height .3s .1s, margin .3s .1s, padding .3s .1s';
    card.style.overflow = 'hidden';
    card.style.maxHeight = card.offsetHeight + 'px';
    requestAnimationFrame(function () {
      card.style.opacity = '0.25';
      card.style.maxHeight = '0px';
      card.style.marginBottom = '0px';
      card.style.paddingTop = '0px';
      card.style.paddingBottom = '0px';
    });
    toast(note);
  }
  function huCardBack(box, id) {
    var b = box.querySelector('button[data-hd][data-id="' + String(id).replace(/"/g, '') + '"]');
    var card = b ? b.closest('.hu-item') : null;
    if (!card) { huLoadQueue(); return; }                 // repainted meanwhile — refetch instead
    card.style.opacity = ''; card.style.maxHeight = ''; card.style.marginBottom = '';
    card.style.paddingTop = ''; card.style.paddingBottom = ''; delete card.dataset.huGone;
  }

})();

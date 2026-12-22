/* view-instructions.js — ALL INSTRUCTIONS (owner, 21 December 2026).
 *
 * "Build a new page inside the portal titled All Instructions, holding every rule and regulation
 *  that plays behind each of the pages in my sidebar. Give me the whole detail as workflow graphs
 *  and, separately, as bullet points — I must be able to read it either way. The workflow must be
 *  simple enough for a fifteen-year-old, nothing confusing, and kept up to date as we change the
 *  system." Then, the same evening: "study every title in the sidebar and reflect their rules in
 *  here too", and "the presentation is third class — make it crisp, beautiful, modern, easy on the
 *  eye".
 *
 * So: seventy entries, one per sidebar title, and a presentation built for reading — a department
 * rail with counts, a search that looks inside every rule, and a workflow drawn as a lit spine with
 * numbered stations rather than a stack of boxes.
 *
 * One page, no engine call: everything on it is written here, so it opens instantly and still works
 * when a feed is down. Each entry carries the date it was last checked against the code.
 *
 * THE LAW FOR WHOEVER COMES NEXT (also in CLAUDE.md at the repo root): when a rule, a timing, a
 * threshold or a page changes, the matching entry in SECTIONS changes in the same commit and its
 * `checked` date moves. A rule that runs and is not written here is a rule nobody can follow.
 *
 * CSS prefix `ix-` (shared-view-file law).
 */
(function () {
  'use strict';

  var IX = { dept: '', sec: '', mode: '', q: '' };   /* nothing is shown until a box is pressed */

  /* The sidebar, group for group, as src/shell.html orders it. A key with no entry simply does not
     appear; a new page is added to its group here and to SECTIONS below, in the same commit. */
  var DEPTS = [
    { name: 'My desk',          hue: 'blue',  keys: ['home', 'tasks', 'deptTasks', 'approvals', 'reports'] },
    { name: 'Management',       hue: 'gold',  keys: ['mgmtDesk', 'deptBoard', 'overview', 'dashboard', 'accountReport', 'accountHealth', 'vatBreakdown', 'itemRisk', 'priceDesk', 'supplierDesk', 'productSourcing', 'truthCheck', 'staffAdmin', 'staffPerformance', 'alerts'] },
    { name: 'Advertising',      hue: 'warn',  keys: ['adtoolOverview', 'adsCentre', 'ppc', 'adSignals', 'adtoolStopped', 'adtoolPeak', 'marketing', 'traffic', 'liveSplit', 'cpc', 'potentialCpc'] },
    { name: 'Orders',           hue: 'ok',    keys: ['orderProcessing', 'ordersBoard', 'tracking', 'orders', 'replacements', 'sourcing'] },
    { name: 'Listings',         hue: 'blue',  keys: ['activeListings', 'goLive', 'listDesk', 'listingCorrections', 'revisionDesk', 'listingDecisions', 'listing', 'listingArchive', 'pipeline', 'calculator'] },
    { name: 'Hunting',          hue: 'gold',  keys: ['huntQueue', 'huntDesk', 'hunting', 'hunting2', 'approvedArchive', 'huntRevisions', 'huntRecords', 'ideaBox'] },
    { name: 'Customer service', hue: 'bad',   keys: ['csShadow', 'csDesk', 'csSignals', 'csReplyDesk', 'csDefenseDesk', 'csRecoveryDesk', 'returns', 'refunds', 'inbox', 'feedback'] },
    { name: 'Library',          hue: 'blue',  keys: ['instructions', 'tools', 'rules'] },
    { name: 'Extras',           hue: 'gold',  keys: ['overviewExtras'] },
    { name: 'Behind it all',    hue: 'warn',  keys: ['clock'] }
  ];

  /* ------------------------------------------------------------------ the content
     Every entry: what the page is, who opens it, where its numbers come from, the flow a person
     and the system walk through, and the same thing as bullets. `checked` is the day the entry was
     last read against the code — move it when you change the entry. */
  var SECTIONS = [

    { key: 'home', label: 'Home', checked: '21 Dec 2026',
      detail: [
        { h: 'What feeds it, and what it feeds', rows: [
          ['Your role and shift', 'Set on <b>Staff &amp; accounts</b> by Management \u2014 that single setting decides every page you can open.'],
          ['Your tasks', 'Come from <b>My tasks</b>, which is fed by every department board and by the rules that raise work on their own.'],
          ['The idea you send', 'Lands on the <b>Idea box</b>, where hunters and Management move it NEW \u2192 PICKED UP \u2192 HUNTED or NOT NOW.'],
          ['The version check', 'Every 4 minutes against the build stamp; a reload is deferred while you are typing.'] ] },
        { h: 'If something looks wrong', items: [
          'A page you expect is missing \u2192 your <b>role</b> is what decides it; ask Management to grant it on Staff &amp; accounts.',
          'Work you finished is still listed \u2192 the task was not submitted, only read; open it and finish it properly.',
          'Your typing vanished \u2192 it did not: reload and read the toast, which says how many fields were restored.'] },
        { h: 'What is actually on it', rows: [
          ['Your tasks', 'Everything assigned to you today, from every department, with the oldest first.'],
          ['Your timetable', 'The shift Management set for you \u2014 it is also what the attendance log is measured against.'],
          ['Today\u2019s agenda', 'What the company is doing today, written by Management.'],
          ['The idea box', 'Goes straight to Management. Ideas that get built are given a shoutout.'] ] },
        { h: 'Things people get caught by', items: [
          'Management does not land here \u2014 they land on the live <b>Business overview</b>, and a department head lands on their own department\u2019s task board.',
          'A page missing from your sidebar is <b>not blocked</b> \u2014 hidden and blocked have never been the same thing; a direct link still opens it if your role may see it.',
          'Everything you type anywhere in the portal is saved as you type and poured back after a reload; a toast tells you how many fields were restored.',
          'A new build never reloads your tab while you were typing in the last <b>10 minutes</b>.'] }
      ],
      what: 'Your own desk. It opens on what you personally have to do today, not on the whole company.',
      who: 'Everyone', source: 'Your tasks, your timetable and the day\u2019s agenda',
      flow: [
        { k: 'start', t: 'You sign in with the company Google account', d: 'New people land on a registration card instead. Management approves them before anything opens.' },
        { k: 'auto', t: 'The portal works out your screens', d: 'Your role\u2019s own pages, plus anything Management granted you on top. You never see a page your role may not open.' },
        { k: 'person', t: 'You read your three things', d: 'Your tasks for today, your timetable (set by Management), and today\u2019s agenda.' },
        { k: 'person', t: 'An idea goes straight to Management', d: 'The idea box on this page reaches Management directly. Ideas that get built are given a shoutout.' },
        { k: 'auto', t: 'The page keeps itself current', d: 'Every tab checks for a new build every 4 minutes and reloads itself once \u2014 but never while somebody has been typing in the last 10 minutes.' }
      ],
      bullets: [
        { h: 'Who sees what', items: [
          'Your screens = your role\u2019s own pages <b>plus</b> whatever Management granted you.',
          'Management does not land here \u2014 they land on the live <b>Business overview</b>.',
          'A page can be hidden from the sidebar and still be reachable by a direct link; hidden has never meant blocked.' ] },
        { h: 'Rules that protect your work', items: [
          'Everything you type into any field is <b>saved as you type</b> and poured back after a reload \u2014 a toast says \u201cRestored N unsaved fields\u201d.',
          'A finished submit clears its own saved draft.',
          'A portal update never reloads your tab while you were typing in the last 10 minutes.' ] }
      ] },

    { key: 'tasks', label: 'My tasks', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging a pile of tasks', rows: [
          ['How old is it', 'Oldest first is the order the board is built in \u2014 age is the first thing to judge by.'],
          ['Is it a rule or a person', 'A rule-raised task repeats until its cause is fixed; a person-assigned one does not.'],
          ['Is it blocked', 'Hand it back with the reason rather than holding it \u2014 a held task is invisible to everybody else.'],
          ['Does it have a twin', 'Your My tasks and your department board show the SAME job. Finishing it once clears both.'] ] },
        { h: 'Where a task can come from', items: [
          'A person assigns it \u2014 Management, a Team Lead, or a desk hand-off.',
          '<b>A rule raises it</b>: a listing with no supplier link, a price revision that qualified, an order sitting unprocessed, a listing due its 72-hour or 7-day revision, a hunt sent back.',
          'An approval becomes a task the moment it is granted \u2014 nobody has to pass it on by hand.'] },
        { h: 'The chasing rules', rows: [
          ['Unprocessed order', 'Past <b>one UK working day</b> the Order Processors and the Ops Head are letter-ed, and it re-rings as the pile grows.'],
          ['When it stays silent', 'Until the data has landed at least once \u2014 so a feed that never ran cannot raise a false alarm.'],
          ['Handing a task back', 'Always carries a reason. A task moves; it is never deleted quietly.'] ] }
      ],
      what: 'Every job that has been given to you, from every department, in one list.',
      who: 'Everyone', source: 'The task store in the Engine, mirrored from the work sheets',
      flow: [
        { k: 'auto', t: 'A task is created', d: 'Either a person assigns it, or a rule raises it \u2014 a missing supplier link, a price revision, an order sitting unprocessed, a listing due its revision.' },
        { k: 'auto', t: 'It lands on the right desk', d: 'Each department has its own task board as the first page of that department, and the task also appears here, on yours.' },
        { k: 'person', t: 'You open it and do the work', d: 'The task carries the listing, the order or the case it is about, so you do not have to go looking.' },
        { k: 'person', t: 'You finish it, or hand it back', d: 'Handing back names the reason. The task does not quietly disappear \u2014 it moves.' },
        { k: 'check', t: 'Is it still sitting there?', d: 'Rules re-ring as a pile grows.',
          outs: [ { a: 'Order unprocessed past 1 working day', b: 'letters the Order Processors and Ops Head' }, { a: 'A whole department quiet', b: 'Management is told' } ] }
      ],
      bullets: [
        { h: 'How tasks appear', items: [
          'People assign them, and <b>rules raise them by themselves</b>: missing supplier link, price revision needed, order unprocessed, listing due a revision.',
          'Every department\u2019s own task board is the <b>first page of that department</b> \u2014 the same tasks, grouped by who owns them.' ] },
        { h: 'Chasing', items: [
          '<b>processWatch</b> runs at half past every hour: any order unprocessed past <b>one UK working day</b> letters the Order Processors and the Ops Head, and re-rings as the pile grows.',
          'It stays silent until the data has landed at least once, so it can never cry wolf about a feed that has not run.' ] }
      ] },

    { key: 'traffic', label: 'Traffic', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging a drop', items: [
          '<b>Impressions flat, views down</b> \u2192 eBay is still showing us; buyers stopped clicking. Look at the price, the photo and the delivery estimate \u2014 this is what happened on 15 December when the estimate crossed Christmas.',
          '<b>Impressions down</b> \u2192 eBay stopped showing us. Look at ads paused, listings ended, and account standards.',
          '<b>Views flat, orders down</b> \u2192 the listing is being read and refused: price, postage or dispatch time.',
          'Never judge any of this on today\u2019s faded bar \u2014 it is a part-day.'] },
        { h: 'Known fleet numbers', rows: [
          ['Fleet click-through', 'Around 0.27\u20130.32% on CPC ads; it broke from 0.32% to 0.27% on 15 December 2026.'],
          ['A healthy account', '18,000\u201325,000 listing views a week.'],
          ['A dark account', 'ABRT showed 165 views in a week while dark.'] ] },
        { h: 'The clock behind it', rows: [
          ['Every 5 minutes', 'The live sampler reads eBay\u2019s running daily total and keeps the rising curve of today.'],
          ['Its own slot', 'It runs at :04, :09, :14\u2026 so a crowded five-minute slot can never starve it.'],
          ['Every hour at :20', 'The quota is worked out from what eBay itself states, and the accounts are spread across the ticks.'],
          ['Every hour at :40', 'eBay\u2019s official report replaces the sampled figures for the closed days.'] ] },
        { h: 'Reading the numbers honestly', items: [
          '<b>Impressions</b> = how often a listing was put in front of a buyer. <b>Views</b> = how often somebody opened it. Views \u00f7 impressions is the click-through.',
          'Today is <b>never</b> a finished figure \u2014 it is drawn faded with a dashed edge, and must not be set against a closed day.',
          'A rise in eBay\u2019s stated quota speeds this page up on its own, because the cadence is read from the quota rather than hard-coded.',
          'Nothing on this page is ever sent to eBay.'] }
      ],
      what: 'eBay\u2019s own traffic figures for each account: how often we were shown, how often we were clicked, and how much of that turned into a sale.',
      who: 'Management, Ops Head, Team Lead, Advertising Manager', source: 'eBay Analytics API \u2014 the Traffic Report',
      flow: [
        { k: 'auto', t: 'Every 5 minutes: the live sampler', d: 'trafficNow reads eBay\u2019s running daily total and keeps the rising curve of the day. It has an invocation of its own at :04, :09, :14 \u2026 so a busy slot can never starve it.' },
        { k: 'auto', t: 'Every hour at :20: the quota is worked out', d: 'How many reads each account may take is decided from the quota eBay itself states, and the accounts are spread across the ticks \u2014 so a tick is one or two calls, not eight.' },
        { k: 'auto', t: 'Every hour at :40: the official report', d: 'trafficSync pulls eBay\u2019s own report and replaces the sampled figures for the closed days.' },
        { k: 'check', t: 'Is today complete?', d: 'No \u2014 eBay never gives a finished figure for the day it is still counting.',
          outs: [ { a: 'Today\u2019s bar', b: 'drawn faded with a dashed edge' }, { a: 'Closed days', b: 'eBay\u2019s final numbers' } ] },
        { k: 'person', t: 'You read it', d: 'Pick an account and a window (7 or 30 days, or your own dates). Impressions in red and views in green stand side by side, with the hour bars under them.' }
      ],
      bullets: [
        { h: 'What the numbers mean', items: [
          '<b>Impressions</b> \u2014 how many times a listing of ours appeared in front of a buyer.',
          '<b>Views</b> \u2014 how many of those turned into somebody opening the listing. Views \u00f7 impressions is the click-through.',
          '<b>Sold / conversion</b> \u2014 how many of those views turned into an order.' ] },
        { h: 'Rules of this page', items: [
          'The day eBay is <b>still counting</b> keeps its colour but is faded with a dashed edge \u2014 never compare it with a closed day.',
          'The five-minute slot only <b>offers</b> a turn; the cadence comes from eBay\u2019s stated quota, so a quota that rises speeds the page up on its own.',
          'Nothing on this page is sent to eBay. It only reads.' ] }
      ] },

    { key: 'overview', label: 'Business overview', checked: '21 Dec 2026',
      detail: [
        { h: 'If a figure looks wrong \u2014 in order', items: [
          '<b>Is the day closed?</b> An open day is missing eBay fees that have not landed; the gap is honest.',
          '<b>Open Account health.</b> A quiet feed shows there before it shows anywhere else.',
          '<b>Open Truth Check.</b> It recomputes the figure by separately written code and shows both answers.',
          '<b>Check the Alerts centre.</b> The 02:00 battery has probably already filed a letter naming the day and the numbers.',
          'Only then look at the sheets \u2014 Sales analysis is the sheets, this page is the live Engine.'] },
        { h: 'What feeds it', rows: [
          ['Orders', 'Synced every 5 minutes.'], ['Finances and fees', 'Hourly.'],
          ['Ads', 'The intraday snapshot every 2 minutes; eBay\u2019s official report every 15.'],
          ['Cases and returns', 'Hourly, plus the 2-minute live watch on an account somebody has open.'],
          ['The nightly check', '02:00 UK, sixteen tests, letters on failure.'] ] },
        { h: 'The profit law, in full', rows: [
          ['Order earning', 'Sale price \u2212 eBay\u2019s real fees (the general-campaign ad fee is already inside those fees).'],
          ['Raw profit', '<b>0.8 \u00d7 (order earning \u2212 AliExpress cost) \u2212 CPC ad fees</b>, ex VAT.'],
          ['Why 0.8', '20% VAT owed on the sale, less the 20% reclaimed on the cost \u2014 the net is four fifths.'],
          ['Actual profit', 'Raw profit \u2212 returns.'],
          ['All ads incl VAT', '(general + CPC) \u00d7 1.2.'] ] },
        { h: 'What sits on the page, in order', items: [
          'The alert strip \u2014 anything needing a person today, above every number.',
          'The collective KPI hero, then today and yesterday.',
          'The dispatch clock: came in \u00b7 processed \u00b7 remaining, per account, refreshed every minute.',
          'Live listings with search \u00b7 profitability split \u00b7 the ROAS gauge \u00b7 returns and cases \u00b7 the account-health grid.'] },
        { h: 'When two screens disagree', items: [
          'On a <b>closed day</b> this page and Sales analysis match to the penny.',
          'On a day still open, some eBay fees have not landed yet and an honest fallback is used \u2014 the small gap is fee completeness, not an error.',
          'A feed that is not wired yet <b>says so</b> rather than printing a zero.'] }
      ],
      what: 'The whole business on one screen for any date range you choose: money, listings, advertising, returns and the health of each account.',
      who: 'Management and Ops Head', source: 'Live Engine reads \u2014 orders, finances, ads, cases',
      flow: [
        { k: 'person', t: 'You pick the window', d: 'A preset (today, yesterday, this month) or your own two dates. Everything below re-reads for exactly that window.' },
        { k: 'auto', t: 'The alert strip loads first', d: 'Anything that needs a person today sits at the very top, before any number.' },
        { k: 'auto', t: 'The money is worked out by the profit law', d: 'Order earning = sale price minus eBay\u2019s real fees. Raw profit = 0.8 \u00d7 (order earning \u2212 AliExpress cost) \u2212 CPC ad fees. Actual profit = raw profit minus returns.' },
        { k: 'auto', t: 'The dispatch clock refreshes every minute', d: 'Came in \u00b7 processed \u00b7 remaining, per account.' },
        { k: 'check', t: 'Two screens disagree by a little on a recent day?', d: 'That is fee completeness, not an error.',
          outs: [ { a: 'Recent day', b: 'some eBay fees have not landed yet \u2014 an honest fallback is used' }, { a: 'Closed day', b: 'matches to the penny' } ] }
      ],
      bullets: [
        { h: 'The profit law \u2014 the same on every screen', items: [
          '<b>Order earning</b> = sale price \u2212 eBay\u2019s real fees (general-campaign ad fees are already inside those fees).',
          '<b>Raw profit</b> = <b>0.8 \u00d7 (order earning \u2212 AliExpress cost)</b> \u2212 CPC ad fees, ex VAT. The 0.8 is the VAT net: 20% owed on the sale, less the 20% reclaimed on the cost.',
          '<b>Actual profit</b> = raw profit \u2212 returns.',
          '<b>All Ads incl VAT</b> = (general + CPC) \u00d7 1.2.' ] },
        { h: 'What else is on it', items: [
          'Alert strip, collective KPI hero, today and yesterday strips, the live-listings table with search.',
          'Profitability split \u2014 chart, account ranking, mini tiles.',
          'Advertising with the ROAS gauge; returns and cases; the account-health grid.',
          'A feed that is not wired yet <b>says so</b> rather than showing an invented number.' ] }
      ] },

    { key: 'adtoolOverview', label: 'Advertising overview', checked: '21 Dec 2026',
      detail: [
        { h: 'What to read here before acting anywhere else', items: [
          'Spend against orders by hour \u2014 the shape tells you whether the money is landing in the hours that sell.',
          'The four parts of the day: money going out in Night 00\u201306 with no orders is the clearest waste there is.',
          'The freshness line at the bottom: if the snapshot is stale, nothing above it is worth a decision.',
          'Then go to <b>Ads command centre</b> to act \u2014 nothing on this page is ever sent to eBay.'] },
        { h: 'The four parts of the day', rows: [
          ['Night', '00\u201306'], ['Morning', '06\u201312'], ['Afternoon', '12\u201317'], ['Evening', '17\u201324'] ] },
        { h: 'Rules of this page', items: [
          'It is the merge of the two old screens \u2014 <b>What to do today</b> and <b>Today at a glance</b>.',
          'Every block is a shared function, so a tile cannot read one way here and another way elsewhere \u2014 there is only one of it.',
          '<b>No profit figure appears here at all.</b> Profit belongs to a listing and lives on the pages that show listings.',
          '<b>Nothing here is ever sent to eBay.</b>',
          'Spend is the orange bar, orders the green one; the last block always says how fresh the rest is.'] }
      ],
      what: 'The front door of the advertising tool: what the money did today and over the window you pick.',
      who: 'Management, Ops Head, Advertising Manager', source: 'The intraday ad snapshot and eBay\u2019s own ad reports',
      flow: [
        { k: 'person', t: 'You pick the window and the account', d: 'Six tiles answer for exactly that window.' },
        { k: 'auto', t: 'The status line says how fresh it is', d: 'Nine tiles for today, then today account by account.' },
        { k: 'auto', t: 'Today is split into four parts of the day', d: 'Night 00\u201306, Morning 06\u201312, Afternoon 12\u201317, Evening 17\u201324 \u2014 the same four everywhere in the tool.' },
        { k: 'auto', t: 'One hourly chart', d: 'Money spent beside orders received, per UK hour. Spend is the orange bar, orders the green one.' },
        { k: 'stop', t: 'Nothing here is ever sent to eBay', d: 'And no profit figure appears on this page at all \u2014 profit belongs to a listing and lives on the pages that show listings.' }
      ],
      bullets: [
        { h: 'What this page is', items: [
          'The merge of the two old screens: <b>What to do today</b> and <b>Today at a glance</b>.',
          'Every block is a shared function, so a tile <b>cannot read one way here and another way elsewhere</b> \u2014 there is only one of it.',
          'The listings table has its own page; account-to-account, day-by-day, budgets and weekdays are all off this one.' ] },
        { h: 'Reading it', items: [
          'Spend bar \u2014 orange, and the only colour used for a loss. Orders bar \u2014 green.',
          'The four parts of the day are fixed: <b>Night 00\u201306 \u00b7 Morning 06\u201312 \u00b7 Afternoon 12\u201317 \u00b7 Evening 17\u201324</b>.',
          'The last block always tells you how up to date the rest is.' ] }
      ] },

    { key: 'dashboard', label: 'Sales analysis', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging a month on this page', rows: [
          ['Margin', 'Actual profit over sold. Under 10% is the line the fleet has been fighting; 15%+ is a good month.'],
          ['Ad waste', 'Spend that bought no order. It is <b>inside</b> All Ads incl VAT, so profit already carries it.'],
          ['Ratio N/T', 'The sheet\u2019s own ad-to-profit line \u2014 the quickest read of whether advertising is paying.'],
          ['Returns', 'Taken off at period level, so a bad return month moves actual profit without touching raw.'],
          ['If a day looks impossible', 'It is the sheet\u2019s own number \u2014 fix it in the sheet; this screen computes nothing.'] ] },
        { h: 'The workbook\u2019s own columns \u2014 never re-worded', rows: [
          ['Sold', 'What the sheet recorded as sold.'],
          ['ACTUAL PROFIT', 'After old returns.'],
          ['AliExpress Cost', 'What was paid to the supplier.'],
          ['All Ads incl VAT', 'Waste is inside this figure, not beside it.'],
          ['RETURNS \u00b7 Margin', 'As the sheet computes them.'],
          ['Raw Profit (T)', '0.8 \u00d7 (order earning \u2212 cost) per account per day.'],
          ['Ratio N/T', 'The sheet\u2019s own ratio line, drawn against ad spend.'] ] },
        { h: 'Why it can differ from the Business overview', items: [
          'This page is <b>the sheets</b>; the Business overview is <b>the live Engine</b>.',
          'On a closed day they match to the penny; on an open day some eBay fees have not landed.',
          'The screen computes nothing of its own \u2014 if a figure is wrong here, it is wrong in the sheet.',
          'A renamed figure would be a wrong figure, so the workbook\u2019s labels are printed exactly.'] }
      ],
      what: 'The company ledger, account by account, built to the same standard as the Running Score sheet.',
      who: 'Management, Ops Head, Advertising Manager, CS', source: 'The Sales Analysis sheets, mirrored every 15 minutes',
      flow: [
        { k: 'auto', t: 'Every 15 minutes the sheets are mirrored', d: 'The trigger fills the cache this screen reads.' },
        { k: 'stop', t: 'The screen computes nothing of its own', d: 'What it shows is what the sheets say. If a figure looks wrong here, it is wrong in the sheet.' },
        { k: 'auto', t: 'The workbook\u2019s own labels are used, never re-worded', d: 'Sold \u00b7 ACTUAL PROFIT (after old returns) \u00b7 AliExpress Cost \u00b7 All Ads incl VAT (waste inside) \u00b7 RETURNS \u00b7 Margin. A renamed figure would be a wrong figure.' },
        { k: 'person', t: 'You read the KPI strip, then the ledger', d: 'Profit is drawn against ad spend with the N/T ratio line. The chips on the tiles narrow everything to one account.' }
      ],
      bullets: [
        { h: 'The columns', items: [
          '<b>Orders \u00b7 Units \u00b7 Raw Profit (T) \u00b7 Ratio N/T \u00b7 Actual Profit (V) \u00b7 Ad Waste</b> \u2014 the sheet\u2019s own names.',
          '<b>Daily books (T)</b> = 0.8 \u00d7 (order earning \u2212 cost) per account per day. Ads sit in their own column and are taken off at period level, exactly as the sheet does it.' ] },
        { h: 'Why it can differ from the Business overview', items: [
          'This page is the <b>sheets</b>; the Business overview is the <b>live Engine</b>. On a closed day they match to the penny.',
          'On a day still open, some eBay fees have not landed, so a small gap is honest, not a bug.' ] }
      ] },

    { key: 'adsCentre', label: 'Ads command centre', checked: '21 Dec 2026',
      detail: [
        { h: 'Working the board', items: [
          '<b>Red waste rows first</b> \u2014 \u00a33+ today with no order. That is the owner\u2019s rule and it outranks everything else on the page.',
          'Before pausing, open the listing\u2019s <b>Product history</b>: a listing with a dead supplier should be fixed, not just silenced.',
          'A listing at <b>ROAS 5</b> is left alone by every rule \u2014 do not touch it by hand either.',
          'Pausing is reversible; ending is not possible here by design, because an ended ad\u2019s figures can never be read back.',
          'If a rule is off (they all start off), this page only shows you the case \u2014 the decision is yours.'] },
        { h: 'Fleet reference points, December 2026', rows: [
          ['Breakeven ROAS', 'About 3.'], ['Fleet ROAS', '3.66 over October; 2.9\u20133.4 in mid-December.'],
          ['Cost per click', '\u00a30.14\u2013\u00a30.16, steady.'],
          ['Loss-making spend', '146 listings carried 30% of all spend in the October audit.'],
          ['Paused ads inside running campaigns', '646 against 1,674 active, fleet-wide, on 21 December.'] ] },
        { h: 'Numbers that decide the board', rows: [
          ['The waste line', '<b>\u00a33 or more spent today with zero orders</b> \u2014 those rows lead the table, in red.'],
          ['Readings in peak hours', 'A listing is read every <b>5 minutes</b>.'],
          ['Readings outside them', 'Every <b>15 minutes</b>.'],
          ['The sampler\u2019s slot', 'Every 2 minutes, with an invocation of its own \u2014 it is one of only two jobs allowed to write to eBay.'],
          ['Quiet hours', '22:00\u201306:00 \u2014 no rule may stop or resume an ad inside them.'],
          ['Daily send cap', '2,000 changes per account per day.'] ] },
        { h: 'The standing law', items: [
          '<b>Pause only.</b> A CPC ad is never ended, removed or archived, and a campaign is never ended \u2014 an ended ad\u2019s figures can no longer be read back from eBay.',
          'Pay-per-sale memberships (General / General Dynamic) may be added and removed: they cost nothing unless the item sells.',
          '<b>A person\u2019s decision stands.</b> No rule turns on an ad that somebody turned off by hand.',
          'A <b>Team Lead sees spend only</b> \u2014 the Engine strips every earning before the page is sent.'] }
      ],
      what: 'Where the advertising is actually watched and acted on: what every account and every listing is spending today, and what is wasting money.',
      who: 'Advertising Manager, Management, Ops Head, Team Lead', source: 'The intraday snapshot, sampled every 2 minutes',
      flow: [
        { k: 'auto', t: 'Every 2 minutes a reading is taken', d: 'The sampler has a slot of its own because it is one of the only two jobs that can write to eBay. Inside peak hours a listing is read every 5 minutes, outside them every 15.' },
        { k: 'auto', t: 'The waste alarm sorts the board', d: 'A listing that has spent \u00a33 or more today with zero orders goes to the <b>top of the table, in red</b>. That is the owner\u2019s rule and nothing outranks it.' },
        { k: 'check', t: 'Is a rule switched on for this?', d: 'All seventeen advertising rules sit behind their own switch and are OFF until the owner turns one on.',
          outs: [ { a: 'Switch on', b: 'the rule may pause an ad by itself' }, { a: 'Switch off', b: 'the page only shows it \u2014 a person decides' } ] },
        { k: 'person', t: 'You act on the row', d: 'Open its Product history, see its 24-hour box, hold it, change its hours or its campaign, or blacklist it from CPC.' },
        { k: 'stop', t: 'Pause only \u2014 never end', d: 'The portal never ends, removes or archives a cost-per-click ad and never ends a campaign. \u201cStopped\u201d means paused, nothing else: an ended ad\u2019s figures can no longer be read back from eBay.' }
      ],
      bullets: [
        { h: 'The standing law', items: [
          '<b>Pause only.</b> A CPC ad is paused, never ended, removed or archived; a campaign is never ended.',
          'Pay-per-sale memberships (General / General Dynamic) may be added and removed \u2014 they cost nothing unless the item sells.',
          '<b>A person\u2019s decision stands.</b> No rule ever turns an ad back on that somebody turned off by hand.' ] },
        { h: 'What you see', items: [
          'Combined tiles \u2192 one card per account \u2192 the per-item board, in eBay\u2019s own vocabulary.',
          'Waste rows first and red: <b>\u00a33+ spent today, no order</b>.',
          'Went-negative signals for the day sit on the page and can be acknowledged with a note.',
          'A <b>Team Lead sees spend only</b> \u2014 the Engine strips every earning before it sends the page.' ] }
      ] },

    { key: 'ppc', label: 'The 17 advertising rules', checked: '21 Dec 2026',
      detail: [
        { h: 'Before turning a switch on', items: [
          'Run the <b>dry run</b> on a past day first and read what it would have done. The 19 December run would have paused <b>340 of 1,038</b> all-day listings overnight.',
          'Turn on <b>one rule at a time</b> and leave it a day \u2014 seventeen at once cannot be told apart afterwards.',
          'Nothing a rule does is permanent: every stop, revision and move is written down and can be undone.',
          'No rule will ever touch an ad a person turned off by hand, and none runs inside quiet hours 22:00\u201306:00.',
          'Second revisions first fell due on <b>22 December 06:00 UK</b> \u2014 rule 5 has work waiting the moment it is switched on.'] },
        { h: 'Every figure the rules run on', rows: [
          ['The brake', '\u00a32 inside a session with nothing sold \u2014 counted again from the last order.'],
          ['The stage', '\u00a35 to spend before the first revision.'],
          ['All-day cap', '\u00a33 a day.'],
          ['Own campaign', '\u00a33 a day for a new listing.'],
          ['All-day ROAS floor', '3.5 \u2014 and only when both the 3-day and 7-day windows are under it.'],
          ['Left alone', 'ROAS 5.'],
          ['Night pause', 'All-day listings under ROAS 4.'],
          ['Morning test', 'ROAS 3, or \u00a32.50 at ROAS 3.5, over 3 mornings.'],
          ['Transition', '48 hours all day on the \u00a32 brake.'],
          ['First revision', '72 hours. Second revision: 7 days, with an SQR campaign built.'],
          ['Three days running', '3.'],
          ['Hours', 'Morning 09\u201313 \u00b7 evening 17\u201322 \u00b7 the day starts at 06:00.'],
          ['Night pause / restore', '21:59 state stored \u00b7 06:01 everything back exactly as it was.'],
          ['Quiet hours', '22:00\u201306:00 \u2014 the night pause and the dawn restore are the only things exempt.'],
          ['General bid', '10% \u00b7 price split \u00a315 \u00b7 send cap 2,000 per account per day.'] ] },
        { h: 'How a switch behaves', items: [
          '<b>Every switch starts off.</b> The owner turns them on one at a time, on the Stop &amp; undo page.',
          'A <b>dry run</b> can replay a whole past day and say what a rule would have done, without touching eBay.',
          'Every stop, revision, fresh \u00a35 and move is written on the Ads command centre and under that listing\u2019s Product history \u2014 and can be undone.',
          'Day 1 of a listing starts at <b>06:00 the morning after go-live</b>.'] },
        { h: 'What the dry run of 19 December showed', items: [
          '1 morning \u00a32 stop \u00b7 0 evening stops \u00b7 2 all-day \u00a33 stops \u00b7 87 new items taken in.',
          'The night rule would have paused <b>340 of 1,038</b> all-day listings under ROAS 4.',
          'The hourly gap-and-double check found 5 gaps and 563 doubles.'] }
      ],
      what: 'The owner\u2019s own advertising rulebook, built into the Engine on 20 December 2026. Every rule has its own switch and every switch starts OFF.',
      who: 'Management and the Advertising Manager turn the switches', source: 'The figures are printed from the Engine, never typed on a page',
      flow: [
        { k: 'start', t: 'A listing goes live', d: 'Its day 1 starts at 06:00 the next morning, UK time.' },
        { k: 'auto', t: 'Rule 1 \u00b7 it gets its own campaign at \u00a33 a day', d: 'One campaign for one new listing.' },
        { k: 'auto', t: 'Rule 3 \u00b7 \u00a35 to spend before the first revision', d: 'When the \u00a35 is gone it waits, marked \u201cWaiting for revision\u201d.' },
        { k: 'check', t: 'Rule 2 \u00b7 the \u00a32 brake', d: 'Inside a session, \u00a32 spent with nothing sold stops the ad. After an order the \u00a32 is counted again from that order.',
          outs: [ { a: 'Sold', b: 'the count restarts from the sale' }, { a: 'Nothing sold', b: 'paused for that session' } ] },
        { k: 'auto', t: 'Rule 4 \u00b7 after 72 hours, the first revision', d: 'The listing is handed to the revision agent. Rule 5: after 7 days a second revision, and an SQR campaign is built.' },
        { k: 'auto', t: 'Rules 9 to 13 \u00b7 the all-day life', d: 'An all-day item under 3.5 ROAS on both the 3-day and the 7-day window is held to \u00a33. Three mornings pass the morning test at ROAS 3 (or \u00a32.50 at 3.5); then 48 hours all day on the \u00a32 brake; then three days running.' },
        { k: 'auto', t: 'Rule 16 \u00b7 21:59 the night pause', d: 'The state of everything is stored, then every all-day listing under ROAS 4 is paused for the night.' },
        { k: 'auto', t: 'Rule 17 \u00b7 06:01 everything back as it was', d: 'Exactly the state that was stored at 21:59 \u2014 nothing new, nothing forgotten.' },
        { k: 'stop', t: 'Rule 7 \u00b7 ROAS 5 is left alone', d: 'A listing earning five times its ad money is never touched by any of the rules above.' }
      ],
      bullets: [
        { h: 'Every rule, by its number', items: [
          '<b>1</b> \u2014 one campaign for each new listing, \u00a33 a day.',
          '<b>2</b> \u2014 the \u00a32 brake in the morning, counted again from the last order.',
          '<b>3</b> \u2014 \u00a35 up to the first revision, then Waiting for revision.',
          '<b>4</b> \u2014 first revision after 72 hours, handed to the revision agent.',
          '<b>5</b> \u2014 second revision after 7 days, SQR campaign built.',
          '<b>6</b> \u2014 out after the last \u00a35.',
          '<b>7</b> \u2014 ROAS 5 is left alone.',
          '<b>9</b> \u2014 the \u00a33 rule on all-day items (3-day and 7-day ROAS both under 3.5).',
          '<b>10</b> \u2014 back through the morning: three mornings and the morning test.',
          '<b>11</b> \u2014 the transition: 48 hours all day on the \u00a32 brake.',
          '<b>12</b> \u2014 evening peak on the \u00a32 brake, each session counted by itself.',
          '<b>13</b> \u2014 three days running.',
          '<b>14</b> \u2014 out of CPC: paused, then into General Dynamic or General at 10%.',
          '<b>15</b> \u2014 gaps and doubles, checked every hour.',
          '<b>16</b> \u2014 21:59: state stored, all-day under ROAS 4 paused.',
          '<b>17</b> \u2014 06:01: everything back as it was.',
          '<b>Readings</b> \u2014 every 5 minutes inside peak hours, sparing outside.' ] },
        { h: 'The figures \u2014 all of them', items: [
          'Brake <b>\u00a32</b> \u00b7 stage <b>\u00a35</b> \u00b7 all-day cap <b>\u00a33</b> \u00b7 own campaign <b>\u00a33 a day</b>.',
          'All-day ROAS floor <b>3.5</b> \u00b7 left alone at ROAS <b>5</b> \u00b7 night pause under ROAS <b>4</b>.',
          'Morning test ROAS <b>3</b>, or <b>\u00a32.50</b> at ROAS <b>3.5</b>, over <b>3</b> mornings.',
          'Transition <b>48 hours</b> \u00b7 first revision <b>72 hours</b> \u00b7 second revision <b>7 days</b> \u00b7 three days running <b>3</b>.',
          'ROAS windows: <b>3 days</b> and <b>7 days</b>. General bid <b>10%</b>. Price split <b>\u00a315</b>.',
          'Morning hours <b>09\u201313</b> \u00b7 evening hours <b>17\u201322</b> \u00b7 the day starts at <b>06:00</b>.',
          'Night pause <b>21:59</b> \u00b7 restore <b>06:01</b> \u00b7 quiet hours <b>22\u201306</b> (a rule may not stop or resume inside them; the night pause and the dawn restore are exempt).',
          'Readings every <b>5</b> minutes in peak, <b>15</b> outside. At most <b>2,000</b> changes sent per account per day.' ] },
        { h: 'How a switch behaves', items: [
          'Every switch starts <b>off</b>. The owner turns it on, one at a time, on the Stop &amp; undo page.',
          'A dry run can replay a whole past day and say what the rule <b>would</b> have done, without touching eBay.',
          'Every stop, revision, fresh \u00a35 and move is written on the Ads command centre and under that listing\u2019s Product history, and can be undone.' ] }
      ] },

    { key: 'activeListings', label: 'All Account Listings', checked: '21 Dec 2026',
      detail: [
        { h: 'What to check on a listing here', items: [
          'Is it still live \u2014 ended listings are marked every 15 minutes, so a listing shown live was live within the quarter-hour.',
          'The <b>API</b> chip means eBay said so on the hourly pull; <b>SHEET</b> means a person wrote it.',
          'A missing column is a role limit, not a gap in the data.',
          'To change anything, go to the page that owns it \u2014 this one is read-only by design.'] },
        { h: 'How it stays fast and true', rows: [
          ['Every hour at :40', 'Listings are pulled from eBay into the Engine \u2014 which is what this page reads, in about a fifth of a second.'],
          ['Every 15 minutes', 'Ended listings are marked, so what is no longer live stops appearing as live.'],
          ['The source chip', '<b>API</b> = read from eBay on the hourly sync. <b>SHEET</b> = a fact kept in the workbooks.'],
          ['Your columns', 'Whatever the server sent after stripping what your role may not see \u2014 the page derives nothing.'] ] },
        { h: 'Worth knowing', items: [
          'If a column is missing, your role was not sent it \u2014 it is not hidden by styling.',
          'Read-only in this version; editing a campaign from the row is a later phase.'] }
      ],
      what: 'Every live listing on every account, in one searchable database.',
      who: 'Management, Ops Head, Team Lead, Advertising Manager, CS, Order Processor, Listing Manager', source: 'The Engine\u2019s own copy, refreshed from eBay every hour',
      flow: [
        { k: 'auto', t: 'Every hour at :40 the listings are pulled from eBay', d: 'listingSync writes them into the Engine, which is what this page reads \u2014 so it answers in about a fifth of a second.' },
        { k: 'auto', t: 'Every 15 minutes ended listings are marked', d: 'A listing that is no longer live stops appearing as live.' },
        { k: 'auto', t: 'The Engine strips the columns your role may not see', d: 'Profit and campaign fields simply do not arrive for a role outside the matrix \u2014 the page renders what it was sent and works nothing out for itself.' },
        { k: 'person', t: 'You search and read', d: 'Each row carries a source chip: <b>API</b> (from eBay) or <b>SHEET</b> (facts from the workbooks).' },
        { k: 'stop', t: 'Read-only', d: 'Nothing on this page changes a listing on eBay.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'The page <b>derives nothing</b>. If a column is missing, your role was not sent it.',
          '<b>API</b> chip = read from eBay on the hourly sync. <b>SHEET</b> chip = a fact kept in the workbooks.',
          'Read-only in this version \u2014 editing a campaign from the row is a later phase.' ] }
      ] },

    { key: 'goLive', label: 'Go-live desk', checked: '21 Dec 2026',
      detail: [
        { h: 'What goes wrong at go-live', items: [
          '<b>Item ID not entered</b> \u2014 the single most expensive mistake on this desk: no campaign, no supplier task, no review task, and the listing quietly advertises nothing.',
          'Published on the wrong account \u2192 the campaign and the books follow the account, so this has to be caught here.',
          'Sent back without a note \u2192 the lister cannot act on it, and it returns unchanged.',
          'A draft reappearing after you published it is not a bug \u2014 the desk remembers; a reappearance means the Item ID never landed.'] },
        { h: 'What entering the Item ID sets off', items: [
          'The advertising campaign for that listing \u2014 its own campaign at <b>\u00a33 a day</b>, with day 1 starting 06:00 the next morning.',
          'The supplier task, so somebody sources it properly.',
          'The 7-day review task.'] },
        { h: 'Rules of the desk', rows: [
          ['Who may publish', 'Only the named publishers \u2014 the server decides that, not the screen.'],
          ['Publishing itself', 'Happens on eBay, as the account. The portal does not publish for you.'],
          ['Sending a draft back', 'Returns it to the lister with your note, and it appears on Listing corrections.'],
          ['A published draft', 'Does not come back on refresh \u2014 the desk remembers what it has dealt with.'],
          ['After go-live', 'At UK midnight every lister is topped up to <b>twelve</b> products from the approved pile.'] ] }
      ],
      what: 'Where a lister\u2019s finished draft is published on eBay and becomes a real listing.',
      who: 'Team Lead, Listing Manager, Management, Ops Head, CS can see it \u2014 only the named publishers may publish', source: 'The listing work store',
      flow: [
        { k: 'person', t: 'A lister finishes a draft and leaves it', d: 'It arrives on this desk straight away. The desk is shared: every publisher sees every waiting draft.' },
        { k: 'person', t: 'A publisher opens the draft on eBay and publishes it', d: 'The portal does not publish for you \u2014 you do it on eBay, as the account.' },
        { k: 'person', t: 'You type the Item ID back into this page', d: 'This is the step that matters. Nothing downstream happens until the Item ID is entered here.' },
        { k: 'auto', t: 'Entering the Item ID fires three things at once', d: 'The advertising campaign, the supplier task, and the 7-day review task.' },
        { k: 'check', t: 'Not good enough to publish?', d: 'Send it back instead.',
          outs: [ { a: 'Send back', b: 'returns to the lister with your note' }, { a: 'Publish', b: 'enter the Item ID here' } ] },
        { k: 'auto', t: 'A published draft does not come back', d: 'The desk remembers what it has dealt with, so a draft you just made live cannot reappear on the next refresh.' }
      ],
      bullets: [
        { h: 'The chain', items: [
          'Lister leaves the draft \u2192 publisher publishes on eBay \u2192 <b>Item ID typed here</b> \u2192 campaign + supplier task + 7-day task fire.',
          'Only the named publishers may publish; the server decides that, not the screen.',
          'Returning a draft reassigns it \u2014 it goes back to the lister with the note you wrote.' ] },
        { h: 'After go-live', items: [
          'At UK midnight every lister\u2019s desk is <b>topped up to twelve</b> products from the approved pile.',
          'The new listing enters the advertising rules at Rule 1: its own campaign at \u00a33 a day, day 1 starting 06:00 the next morning.' ] }
      ] },

    { key: 'huntQueue', label: 'Hunt approvals', checked: '21 Dec 2026',
      detail: [
        { h: 'Reviewing a hunt properly', items: [
          'Recompute the profit with the <b>Order earning calculator</b> rather than trusting the hunter\u2019s figure.',
          'Open the supplier links and check the product is live, shipping to the UK, and at the price claimed.',
          'Check the competitor\u2019s selling price against the AliExpress price \u2014 a thin gap is the most common refusal.',
          'A refusal with a reason trains the hunter; a refusal without one produces the same hunt next week.',
          'Approving does <b>not</b> assign a lister \u2014 that is the separate Send to listers step.'] },
        { h: 'Why a hunt is refused', items: [
          'Profit too thin after fees.',
          '<b>Breaks the \u00a34 profit principle.</b>',
          'Profit too small for the volume it would need.',
          'The AliExpress price is high against the competitor\u2019s selling price.',
          'The reason chips compose the comment; free text is welcome around them.'] },
        { h: 'The backup workbook \u2014 three rules', rows: [
          ['Nothing is ever deleted', 'A product that leaves the database keeps its row at the bottom of the tray it was last in.'],
          ['An empty read is refused', 'Not mirrored \u2014 so a Google fault can never blank the file.'],
          ['Do not rename the three tabs', 'The portal finds them by name: Pending for approval \u00b7 Approved \u00b7 No approved.'],
          ['The repair sweep', 'Every 5 minutes: a status edited straight in a sheet, a dragged row, a write that never landed.'],
          ['Who may open it', 'Reviewers, from Hunt approvals \u2192 Backup sheet. Hunters are not given the link \u2014 it holds every hunter\u2019s rows and profit figures.'] ] }
      ],
      what: 'Where a hunter\u2019s proposed product is approved, refused, or sent back for more work.',
      who: 'Reviewers \u2014 Management, Ops Head, Team Lead', source: 'The hunting database, mirrored live into a backup workbook',
      flow: [
        { k: 'person', t: 'A hunter submits a product', d: 'The full hunt \u2014 the product, its supplier links, the competitor reading and the hunter\u2019s own profit calculation.' },
        { k: 'auto', t: 'It is written into the backup workbook the same moment', d: 'Pending for approval \u00b7 Approved \u00b7 No approved \u2014 the same columns as the database.' },
        { k: 'person', t: 'A reviewer decides', d: 'Approved, Not approved, or Revision required. A refusal carries a reason \u2014 the chips write it for you.' },
        { k: 'check', t: 'Does it clear the money test?', d: 'The \u00a34 profit principle is the standing rule.',
          outs: [ { a: 'Under \u00a34, thin margin, or the AliExpress price is high against the competitor', b: 'refuse, with the reason' }, { a: 'Clears it', b: 'approve' } ] },
        { k: 'auto', t: 'Every 5 minutes the mirror is repaired', d: 'A status edited straight in a sheet, a row somebody dragged, a write that never landed \u2014 the sweep finds it and puts it back.' },
        { k: 'auto', t: 'Approved products reach the listers', d: 'At UK midnight each lister is topped up to twelve from the approved pile.' }
      ],
      bullets: [
        { h: 'Three rules of the backup workbook', items: [
          '<b>Nothing is ever deleted.</b> A product that leaves the database keeps its row at the bottom of the tray it was last in.',
          '<b>An empty read is refused, not mirrored</b> \u2014 a Google fault cannot blank the file.',
          '<b>Do not rename the three tabs.</b> The portal finds them by name.' ] },
        { h: 'Reasons a hunt is refused', items: [
          'Profit too thin after fees \u00b7 breaks the <b>\u00a34 profit principle</b> \u00b7 profit too small for volume \u00b7 AliExpress price high against the competitor\u2019s price.',
          'The reason chips compose the comment; free text is welcome around them.' ] },
        { h: 'Who may see what', items: [
          'Hunters do not get a link to the backup workbook \u2014 it holds every hunter\u2019s rows and their profit figures.',
          'Reviewers reach it from <b>Hunt approvals \u2192 Backup sheet</b>.' ] }
      ] },

    { key: 'tracking', label: 'eBay Live Tracking', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging a slow parcel', items: [
          '<b>Still in China past day 4</b> \u2192 the supplier is slow, not the courier. That is a Supplier sourcing problem.',
          '<b>Arrived UK, no courier scan</b> \u2192 wait a day; the handover scan is the usual gap.',
          '<b>No movement at all past day 11</b> \u2192 treat it as lost: the CS page carries the one message naming replacement or refund.',
          'Delivered means the tracking says so. The sheet saying so is not evidence.',
          'Fleet reference: <b>76.5%</b> of parcels arrive inside 7 days, and the China leg is <b>59%</b> of the gap on the slow ones.'] },
        { h: 'The clock on a parcel', rows: [
          ['Books mirrored', 'Every 15 minutes \u2014 each account\u2019s day tabs, row colours included, because a colour carries meaning.'],
          ['Tracking read', 'Five times a day until delivered: <b>08:00, 11:00, 14:00, 17:00 and 20:00 UK</b>.'],
          ['Days on the page', '1 to 13 \u2014 day 1 is today\u2019s orders, day 13 the orders placed thirteen days ago; they roll forward at midnight.'],
          ['Longer spans', '15, 20, 25, 30 days, or your own two dates.'],
          ['Yellow or orange row', 'A cancelled order \u2014 taken out of the day\u2019s count.'],
          ['The day total', 'Tallied against eBay\u2019s own order list. The day\u2019s number is absolute, not the sheet\u2019s opinion.'],
          ['Delivered', 'Confirmed from the tracking, never from what the sheet says.'] ] },
        { h: 'The speed tiers', items: [
          'Everything delivered <b>by day 7\u201310</b> \u00b7 <b>by day 11\u201315</b> \u00b7 <b>later</b>.',
          'The standing re-valuation runs at <b>00:00, 12:00 and 17:00 UK</b>, takes a daily snapshot, and marks each listing new, improved, worsened or dropped.'] },
        { h: 'The supplier problems card', items: [
          'Up to <b>three supplier links per selling listing</b>, covering everything that sold in the last 28 days.',
          'The Engine\u2019s own read can only say \u201cthe page exists\u201d \u2014 AliExpress keeps the title of a product that is gone \u2014 so the eyes are the office reader.',
          'Choice alternatives are judged at <b>4.9 rating, 5,000 sold, 500 reviews</b>.',
          'If AliExpress shows a robot check the reader <b>stops</b> and waits for a person. We never route around a rate limit.',
          'Everything on the page is a box the reader presses; nothing is listed until a box is pressed, and pressing a lit box puts it away.'] }
      ],
      what: 'Where every parcel is, on the day it was ordered: left China, arrived in the UK, with the courier, out for delivery, delivered, refused.',
      who: 'Management, Ops Head, Team Lead, Order Processors, CS', source: 'The order books, tallied against eBay\u2019s own order list',
      flow: [
        { k: 'auto', t: 'Every 15 minutes the books are mirrored', d: 'Each account\u2019s day tabs are copied into the Engine \u2014 row colours included, because a colour carries meaning.' },
        { k: 'auto', t: 'The tracking is read five times a day', d: 'Until the parcel is delivered. 8, 11, 14, 17 and 20:00 UK.' },
        { k: 'check', t: 'Is the row yellow or orange?', d: 'That is a cancelled order.',
          outs: [ { a: 'Yellow / orange', b: 'taken out of the day\u2019s count' }, { a: 'Normal row', b: 'counted' } ] },
        { k: 'auto', t: 'The day is tallied against eBay', d: 'The book\u2019s day total must agree with eBay\u2019s own order list \u2014 the day\u2019s number is absolute, not the sheet\u2019s opinion.' },
        { k: 'person', t: 'You press a day, and it opens', d: 'Days run 1 to 13 (1 = today\u2019s orders, 13 = the orders placed thirteen days ago) and roll forward at midnight. Longer spans of 15, 20, 25, 30 days or your own dates.' },
        { k: 'stop', t: 'Delivered means confirmed by the tracking', d: 'Not what the sheet says. Nothing is listed until a box is pressed, and pressing a lit box puts the list away.' }
      ],
      bullets: [
        { h: 'How the page behaves', items: [
          'Every number is a box you press, and it opens <b>exactly its own orders, in place</b>.',
          'Nothing is listed until a box is pressed \u2014 press the lit box again to put it away.',
          'Every reason a parcel is expected to miss is <b>explained on the page itself</b>, never left as a guess.' ] },
        { h: 'The speed tiers', items: [
          'Listings are sorted into tiers: everything delivered <b>by day 7\u201310</b>, <b>by day 11\u201315</b>, or <b>later</b>.',
          'The standing re-valuation runs at <b>00:00, 12:00 and 17:00 UK</b> with a daily snapshot, and marks each listing new, improved, worsened or dropped.' ] },
        { h: 'The supplier problems card', items: [
          'Up to <b>three supplier links per selling listing</b>, covering every listing that sold in the last 28 days.',
          'The eyes on those links are the office reader, not the Engine: the Engine\u2019s own read can only say \u201cthe page exists\u201d, because AliExpress keeps the title of a product that is gone.',
          'If AliExpress shows a robot check, the reader <b>stops</b> and waits for a person. We never route around a rate limit.' ] }
      ] },

    { key: 'csShadow', label: 'eBay Live Customer Service', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging a case before you answer', items: [
          '<b>Read the order first</b>, not the message: the tracking, the day it was bought, what it earned. The card carries all three.',
          '<b>Not received</b> \u2192 the courier decides the answer. Moving = wait, honestly dated. Not moving past day 11 = replacement or refund, in one message.',
          '<b>Item not as described</b> \u2192 eBay funds nothing; the earning on the card is what the decision costs.',
          '<b>Damaged</b> \u2192 ask for a photo before promising anything; it is also the supplier evidence.',
          'A case the buyer escalated is on eBay\u2019s clock, not ours \u2014 INR escalations go at 00:01 UK.'] },
        { h: 'What is never done here', items: [
          'Never promise a date the tracking does not support. A missed promise turns a slow parcel into a defect.',
          'Never refund and replace for the same case without saying so plainly \u2014 that is paying twice.',
          'Never close a case by apology alone: the money question stays open until somebody answers it.',
          'Every refund and every replacement is written back to the order book and the RETURNS workbook \u2014 not typed into eBay and forgotten.'] },
        { h: 'The overnight queue', rows: [
          ['Every 15 minutes', 'Every account\u2019s eBay inbox is read.'],
          ['Every 2 minutes', 'An account somebody has open is re-read.'],
          ['00:01 UK', 'Item-not-received cases that qualify are escalated to eBay.'],
          ['01:30 UK', 'The policy gate.'],
          ['03:00 UK', 'The silence and thank-you guards.'],
          ['04:12 UK', 'The says-delivered courier claim.'],
          ['Sending', 'An answer is sent in about a second; the eBay work runs in resumable passes so nothing is ever sent twice.'] ] },
        { h: 'The kinds a message is sorted into', items: [
          'Where is my order \u00b7 proof of delivery \u00b7 fault \u00b7 damage \u00b7 wrong item \u00b7 not as described \u00b7 return \u00b7 cancel \u00b7 before the sale \u00b7 after the sale \u00b7 invoice \u00b7 feedback \u00b7 acknowledgement \u00b7 other.'] },
        { h: 'Rules nobody breaks', items: [
          'A <b>closed return is not a refund</b> \u2014 the order\u2019s own refund record is the truth.',
          'A case marked red as <b>not delivered</b> always carries a refund option, and the owner presses it himself.',
          'A row the sheet no longer says is approved is taken <b>out of Send</b> and marked disapproved.',
          'A row the buyer\u2019s own open case blocks is held out of Send and shown red.',
          'Refund and cancellation boxes show the <b>order earning</b> (sold minus eBay fees); accepted cancellations are painted orange.',
          'Courier-confirmed lost in transit gets the one message naming replacement or refund.'] }
      ],
      what: 'Every buyer message on every account, with the whole conversation, the reply the system would send, and the reply the team actually sent.',
      who: 'Management, Ops Head, Team Lead, CS \u2014 all of them in full', source: 'eBay\u2019s own messaging API, read every 15 minutes',
      flow: [
        { k: 'auto', t: 'Every 15 minutes every account\u2019s inbox is read', d: 'And the live watch re-reads an account somebody has open every 2 minutes.' },
        { k: 'auto', t: 'Each message is sorted into a kind', d: 'Where is my order \u00b7 proof of delivery \u00b7 fault \u00b7 damage \u00b7 wrong item \u00b7 not as described \u00b7 return \u00b7 cancel \u00b7 before the sale \u00b7 after the sale \u00b7 invoice \u00b7 feedback \u00b7 acknowledgement \u00b7 other.' },
        { k: 'auto', t: 'Two or three replies are drafted', d: 'In the house style of the team\u2019s own CS playbook. The system never sends one on its own unless a rule for that kind has been switched on.' },
        { k: 'person', t: 'You press Approve and send', d: 'One confirmation, then it goes through the Engine to eBay. Or <b>Ignore for now</b> \u2014 the case is set aside and comes back by itself when the conversation grows.' },
        { k: 'check', t: 'Is it a not-delivered case?', d: 'Those carry a refund option \u2014 and the owner presses it himself.',
          outs: [ { a: 'Courier confirms lost', b: 'the one message offering replacement or refund' }, { a: 'Buyer has an open case', b: 'held out of sending, in red' } ] },
        { k: 'auto', t: 'Overnight the queue is worked', d: 'The policy gate at 01:30, the silence and thank-you guards at 03:00, the says-delivered courier claim at 04:12 \u2014 and an escalation to eBay at 00:01 on cases that qualify.' }
      ],
      bullets: [
        { h: 'Rules the team never breaks', items: [
          'A <b>closed return is not a refund</b> \u2014 the order\u2019s own refund record is the truth.',
          'A case marked red as <b>not delivered</b> always gets a refund option, pressed by the owner, never automatically.',
          'A row the sheet no longer says is approved is taken <b>out of Send</b> and marked disapproved.' ] },
        { h: 'How the board reads', items: [
          'Kind \u2192 account \u2192 the cases, with the replies, each number opening its own list.',
          'Three charts \u2014 by day, by kind, how the team answers \u2014 and every bar is a filter.',
          'Refund and cancellation boxes show the <b>order earning</b> (sold minus eBay fees), and the month pills reconcile against the refunds ledger.' ] }
      ] },

    { key: 'orderProcessing', label: 'Order processing', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging the day', items: [
          'The only question is <b>cost and order number both written</b>. A processor who bought it but wrote nothing shows as not processed \u2014 and that is correct, because nothing downstream can find it.',
          'Compare the cost beside the count with what you expect to pay: a day that is cheap per order usually means rows are missing, not that buying went well.',
          'Past one UK working day the letters start, and they re-ring as the pile grows.',
          'A past day never changes on its own \u2014 if it looks wrong, somebody edited the book.'] },
        { h: 'The test, and the clock', rows: [
          ['Processed means', 'The <b>AliExpress cost</b> and the <b>AliExpress order number</b> are both written on the row. Nothing else counts.'],
          ['Whose day', 'A UK day \u2014 the day tabs hold UK days.'],
          ['The buying day', 'Turns at <b>03:00 UK</b>, for the second shift.'],
          ['Refresh', 'Today re-reads every 2 minutes; a past day is history and does not poll.'],
          ['Costs', 'The AliExpress cost stands beside every count and grows with it \u2014 hero, account cards, tiles and the 14-day strip all agree.'],
          ['Chasing', 'Past one UK working day, the Order Processors and the Ops Head are letter-ed, and it re-rings as the pile grows.'] ] },
        { h: 'Where the figures come from', items: [
          'The Engine reads the <b>day tab\u2019s mirror first</b> and eBay\u2019s own order list behind it \u2014 so the page shows what the processors actually wrote, not what eBay assumes.',
          'Buckets are buttons: pressing one filters the table rather than opening another screen.'] }
      ],
      what: 'One UK day of orders, and whether each one has actually been bought from AliExpress.',
      who: 'Management, Ops Head, Team Lead', source: 'The day tabs of the order books, with eBay\u2019s order list behind them',
      flow: [
        { k: 'start', t: 'An order lands on eBay', d: 'It joins today\u2019s UK day \u2014 the day tabs hold UK days.' },
        { k: 'person', t: 'A processor buys it on AliExpress', d: 'And writes two things on the row: the <b>AliExpress cost</b> and the <b>AliExpress order number</b>.' },
        { k: 'check', t: 'Are both written?', d: 'That is the whole test, and it has not changed since 12 October.',
          outs: [ { a: 'Both written', b: 'processed' }, { a: 'One or neither', b: 'not processed' } ] },
        { k: 'auto', t: 'The page re-reads every 2 minutes', d: 'Today only. A past day is history and does not poll. The AliExpress cost stands beside every count and grows with it.' },
        { k: 'auto', t: 'An order left too long is chased', d: 'Past one UK working day, the Order Processors and the Ops Head are letter-ed, and it re-rings as the pile grows.' },
        { k: 'person', t: 'You read the buckets', d: 'Hero count, one card per account, the buckets as buttons that filter the table, a 14-day strip, and a one-word state on every row.' }
      ],
      bullets: [
        { h: 'The rule', items: [
          '<b>Bought = the AliExpress cost AND the AliExpress order number are both on the row.</b> Nothing else counts as processed.',
          'The Engine reads the <b>day tab\u2019s mirror first</b> and eBay\u2019s order list behind it \u2014 so the page shows what the processors actually wrote, not what eBay assumes.',
          'The day is a <b>UK day</b>; the buying day turns at 03:00 UK for the second shift.' ] },
        { h: 'What the costs beside the counts mean', items: [
          'It is the cost of <b>exactly the orders counted as processed</b> \u2014 hero, account cards, tiles and the day strip all agree.',
          'Costs refresh on their own every 2 minutes.' ] }
      ] },

    { key: 'priceDesk', label: 'Price revision', checked: '21 Dec 2026',
      detail: [
        { h: 'Making the call on a row', items: [
          '<b>Neutral negative</b> \u2192 the price itself is wrong. Revise or end; advertising cannot save it.',
          '<b>Neutral positive, with-ads negative</b> \u2192 the advertising is too expensive for this listing, not the price. That is an advertising decision.',
          '<b>Cost moved into red or critical</b> \u2192 check Supplier sourcing for a cheaper live supplier before revising the price.',
          '<b>Locked by a sale event</b> \u2192 eBay will refuse the revision; take it out of the event in Seller Hub first.',
          'Every verdict settles the item\u2019s open supplier alert, so do not also clear that by hand.'] },
        { h: 'The cost-move tiers', rows: [
          ['Under 10p', 'Noise \u2014 listed, not queued.'], ['Low', '10p'], ['Moderate', '20p'],
          ['Serious', '30p'], ['Red', '50p'], ['Critical', '\u00a31'] ] },
        { h: 'The two views, and why both exist', items: [
          '<b>Neutral</b> \u2014 not a penny of advertising in the sum. If a listing cannot earn at its own price, no amount of advertising fixes it.',
          '<b>With ads</b> \u2014 the last <b>14 days</b> of advertising divided across the units sold. This is what the listing really earns today.',
          'Every listing is judged at <b>the price buyers actually paid</b>, after discounts and promotions \u2014 not the price on the listing.',
          'Whether to run CPC on it afterwards is a separate decision, and the owner\u2019s.'] },
        { h: 'What a verdict does', items: [
          'It becomes a listing task, exactly as Listing decisions raises one.',
          'It <b>settles that item\u2019s open supplier alert</b>, so the same problem is not reported twice.',
          'A <b>Team Lead</b> works the desk with every earning stripped server-side \u2014 the profit columns and the calculator come off the screen rather than filling with dashes.'] }
      ],
      what: 'Every live listing judged twice: does its price alone clear the minimum profit, and does it still clear it once the last fortnight\u2019s advertising is charged against each unit.',
      who: 'Management, Ops Head, Pricing \u2014 and a Team Lead, with every earning stripped',
      source: 'One Engine read that judges every active listing at the price buyers actually paid',
      flow: [
        { k: 'auto', t: 'Every active listing is judged at its real selling price', d: 'Not the price on the listing \u2014 the price buyers actually paid, after discounts and promotions.' },
        { k: 'check', t: 'Which of the two views are you reading?', d: 'The owner\u2019s two rules. They answer different questions and must never be mixed.',
          outs: [ { a: 'Neutral', b: 'no advertising in it at all \u2014 does the price itself earn enough?' }, { a: 'With ads', b: 'the last 14 days\u2019 advertising charged per unit' } ] },
        { k: 'auto', t: 'The supplier\u2019s cost moves are tiered', d: 'Under 10p \u00b7 low 10p \u00b7 moderate 20p \u00b7 serious 30p \u00b7 red 50p \u00b7 critical \u00a31. The tier decides what gets looked at first, not what happens to it.' },
        { k: 'person', t: 'You give one of three verdicts', d: '<b>Revise</b>, <b>don\u2019t revise</b>, or <b>end it</b>. Nothing on this page changes a price by itself.' },
        { k: 'auto', t: 'A verdict becomes a listing task', d: 'Exactly as Listing decisions raises one \u2014 and it also settles that item\u2019s open supplier alert, so the same problem is not reported twice.' },
        { k: 'stop', t: 'Whether to run advertising on it is a separate decision', d: 'The neutral view answers only whether the price stands on its own. Running CPC on top of it is the owner\u2019s call afterwards.' }
      ],
      bullets: [
        { h: 'The two views, and why', items: [
          '<b>Neutral</b> \u2014 not a penny of advertising in the sum. If a listing cannot earn at its own price, no amount of advertising fixes it.',
          '<b>With ads</b> \u2014 the last <b>14 days</b> of advertising divided across the units sold. This is what the listing really earns today.' ] },
        { h: 'The cost-move tiers', items: [
          'Under 10p \u00b7 <b>low</b> 10p \u00b7 <b>moderate</b> 20p \u00b7 <b>serious</b> 30p \u00b7 <b>red</b> 50p \u00b7 <b>critical</b> \u00a31.',
          'A tier is a queue, not a verdict \u2014 a person still decides.' ] },
        { h: 'Who sees what', items: [
          'Per-unit profit sits on every row, so the page is Management, Ops Head and Pricing.',
          'A <b>Team Lead</b> works the desk too \u2014 which listings to revise, what to list them at, what sold, which supplier costs moved \u2014 but the Engine strips every earning before it sends the page, and the profit columns and the calculator come off the screen rather than filling with dashes.' ] }
      ] },

    { key: 'supplierDesk', label: 'Supplier sourcing', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging a supplier row', items: [
          'A page that loads proves <b>nothing</b> \u2014 AliExpress keeps the page of a product that is gone. The office reader is the only real test.',
          'Cost moved 30p+ today \u2192 it is on the board; above 50p it is red and worth revising the price.',
          'No supplier anywhere on a listing that sells \u2192 that is the worst case on the page; it is sorted by 30-day sales for that reason.',
          'An account feeding no costs at all \u2192 a processor is not writing the cost in; fix the person, not the listing.',
          'Choice alternatives are judged at <b>4.9 rating, 5,000 sold, 500 reviews</b> before they are offered as a swap.'] },
        { h: 'What the board shows without an item number', items: [
          'Live listings with <b>no supplier anywhere</b>.',
          'Today\u2019s <b>30p and over</b> cost moves.',
          'Accounts whose order book is feeding <b>no costs at all</b> \u2014 usually a processor not writing the cost in.'] },
        { h: 'The rules', rows: [
          ['Three slots', 'Three supplier links per selling listing, covering everything sold in the last 28 days.'],
          ['Variations', 'Never compared with each other \u2014 the 120cm light is not judged against the 80cm. Each carries its own cost and verdict.'],
          ['Auto-reprice', 'Shadow only: the price each variation would be set to is shown, and sent nowhere.'],
          ['Sale events', 'A listing inside a running sale event is marked <b>locked</b> \u2014 eBay refuses the revision until a person takes it out in Seller Hub.'],
          ['Who sees it', 'Management, Ops Head, Pricing, Team Lead and Order Processors \u2014 earnings stripped for the order team.'],
          ['Link filling', 'Watched every 15 minutes, swept at :32, and a hunt\u2019s own product links are copied across at go-live.'] ] }
      ],
      what: 'One item number, and everything we know about where it is bought: all three suppliers, today\u2019s cost, every past order and what was paid, and each variation judged on its own.',
      who: 'Management, Ops Head, Pricing, Team Lead and the Order Processors',
      source: 'The same Engine read the Price revision card uses',
      flow: [
        { k: 'person', t: 'You type an item number', d: 'With no item number the page is the board instead \u2014 live listings with no supplier anywhere, today\u2019s 30p-and-over cost moves, and accounts whose order book is feeding no costs at all.' },
        { k: 'auto', t: 'Its three suppliers come up with today\u2019s cost', d: 'Which one is the main supplier, how each is working, and the cost paid on every past order against the supplier it was bought from.' },
        { k: 'stop', t: 'A variation is never compared with another variation', d: 'The owner\u2019s rule: never set the 120cm light\u2019s cost against the 80cm one. Each variation carries its own cost and its own verdict.' },
        { k: 'auto', t: 'The suggested new price is shown, and sent nowhere', d: 'The automatic repricing runs in shadow: you see the price each variation would be set to. Nothing leaves the page.' },
        { k: 'check', t: 'Is the listing inside a running sale event?', d: 'eBay will refuse the revision while it is.',
          outs: [ { a: 'In a sale event', b: 'marked locked \u2014 a person takes it out in Seller Hub first' }, { a: 'Free', b: 'the revision can be made' } ] },
        { k: 'auto', t: 'The links keep themselves filled', d: 'Every quarter-hour the supplier links are watched and the gaps swept; a hunt\u2019s own product links are copied across the moment the listing goes live.' }
      ],
      bullets: [
        { h: 'The rules', items: [
          '<b>Three supplier links per selling listing</b>, covering everything that sold in the last 28 days.',
          '<b>Every variation on its own.</b> Sizes and colours have different costs; a single average would be a lie.',
          'The auto-reprice is <b>shadow only</b> \u2014 shown, never sent.',
          'A listing in a <b>running sale event is locked</b>: eBay refuses the revision until somebody takes it out of the event in Seller Hub.' ] },
        { h: 'The board, when you give no item number', items: [
          'Live listings with <b>no supplier anywhere</b>.',
          'Today\u2019s <b>30p and over</b> cost moves.',
          'Accounts whose order book is feeding <b>no costs at all</b> \u2014 usually a processor not writing the cost in.' ] },
        { h: 'Who sees what', items: [
          'Opened to the <b>order team</b> (Order Processors and their Team Lead) in December \u2014 the Engine strips their earnings.',
          'Whether a supplier link is actually alive is answered by the <b>office reader</b>, not by the Engine: AliExpress keeps the page of a product that is gone, so a page that loads proves nothing.',
          'If AliExpress shows a robot check, the reader <b>stops and waits for a person</b>. We never route around it.' ] }
      ] },

    { key: 'mgmtDesk', label: 'Management desk', checked: '21 Dec 2026',
      detail: [
        { h: 'Reading the night\u2019s letters', items: [
          '<b>Books vs orders</b> failing on a closed day is the most serious one on the list \u2014 the ledger and reality have parted.',
          '<b>The 0.8 law</b> failing means profit is being overstated by 25%; it is caught within a day for that reason.',
          '<b>A dead account feed</b> beats every other letter for urgency: nothing downstream of it can be trusted.',
          'Ads vs eBay\u2019s official report differing by a little is normal mid-day and not normal on a closed day.'] },
        { h: 'The nightly battery \u2014 02:00 UK, sixteen checks', items: [
          '<b>Books match orders</b>, per closed day.',
          '<b>Books carry the 0.8 law</b> \u2014 a slip back to pre-VAT books would overstate profit by 25%, and this catches it within a day.',
          'No sync job stuck failing (erroring six hours with no success).',
          '<b>Every account feed alive</b> \u2014 an account that sold this week but has been quiet 18 hours means a dead token or a collapse.',
          'Intraday ads agree with eBay\u2019s official report \u00b7 fee sanity \u00b7 duplicates \u00b7 future-dated rows \u00b7 zero-priced listings.'] },
        { h: 'How it heals itself', rows: [
          ['Stale nightly job', 'An hourly sentinel re-runs anything gone stale past <b>26 hours</b>.'],
          ['Missing backup', 'Letters Management by itself, and the battery rings if no backup stamp lands within 26 hours.'],
          ['A letter', 'Is resolved only after acting. \u201cResolve all of this type\u201d is for a flood, not for tidying.'],
          ['First place to look', 'Account health, then the Alerts centre \u2014 the battery has almost certainly already filed a letter.'] ] }
      ],
      what: 'The approvals and the pending work that only Management can clear.',
      who: 'Management and Ops Head', source: 'The Engine\u2019s pending queues',
      flow: [
        { k: 'auto', t: 'Anything needing Management arrives here', d: 'New people waiting for access, department items waiting for a decision, letters nobody has acted on.' },
        { k: 'person', t: 'You approve or refuse', d: 'A new person\u2019s role and shift are set here \u2014 that is what decides which pages they will see.' },
        { k: 'auto', t: 'Letters are filed by the nightly battery', d: 'Sixteen checks run at 02:00 UK; each failure becomes a letter in the Alerts centre naming the day and the numbers.' },
        { k: 'person', t: 'Resolve a letter only after acting on it', d: '\u201cResolve all of this type\u201d exists for a flood, not for tidying up.' },
        { k: 'auto', t: 'A missed job heals itself', d: 'An hourly sentinel re-runs any nightly job that goes stale past 26 hours.' }
      ],
      bullets: [
        { h: 'The nightly battery (02:00 UK)', items: [
          '<b>Books match orders</b>, per closed day.',
          '<b>Books carry the 0.8 law</b> \u2014 a slip back to pre-VAT books would overstate profit by 25%, and this catches it within a day.',
          'No sync job stuck failing (erroring 6 hours with no success).',
          'Every account feed alive \u2014 an account that sold this week but has been quiet 18 hours means a dead token or a collapse.',
          'Intraday ads agree with eBay\u2019s official report; fee sanity; duplicates; future-dated rows; zero-priced listings.' ] },
        { h: 'If something looks wrong', items: [
          'Open <b>Account health</b> first \u2014 sync problems surface there, and Validation gives a full answer in one press.',
          'Check the <b>Alerts centre</b>; the battery has almost certainly already filed a letter.',
          'Use the matching <b>ops button</b> (pull orders, request reports, re-roll books) rather than editing data by hand.' ] }
      ] },

    { key: 'staffPerformance', label: 'Staff performance', checked: '21 Dec 2026',
      detail: [
        { h: 'Making a fair call', items: [
          'Read the <b>three parts separately</b> before the total \u2014 a strong rubric hiding poor attendance is a different conversation from the reverse.',
          'A missing part never lowers anybody: the weights re-balance over what is known, so a short week is not a bad week.',
          'Attendance comes from the day log, which comes from the clock-ins \u2014 not from anyone\u2019s memory of who was late.',
          'Output is only what the portal recorded: tasks on time, reports filed, hunts approved. Work done outside the portal is invisible to it, and that is the manager\u2019s job to weigh.'] },
        { h: 'The score, 0\u2013100', rows: [
          ['Rubric', '<b>50%</b> \u2014 the manager\u2019s judgement, answered as click boxes with their points shown.'],
          ['Attendance', '<b>25%</b> \u2014 straight out of the day log, not from memory.'],
          ['Output', '<b>25%</b> \u2014 what the portal itself recorded: tasks on time, reports filed, hunts approved.'],
          ['A missing part', 'Never lowers a score; the weights re-balance over what is known.'],
          ['Clock-ins', 'Come from the \u201cStart office working\u201d button.'] ] },
        { h: 'What the page holds', items: [
          '<b>Day log</b> \u2014 who came, when, how late, who was absent and why, with the sick note or leave letter attached to that day.',
          '<b>Weekly review</b> \u2014 the rubric, with the week\u2019s attendance and the portal\u2019s output figures beside it.',
          '<b>People</b> \u2014 one file per person: score, trend, attendance, documents, warnings, praise.',
          '<b>Records</b> \u2014 the late register, the absence register, the documents, the warnings.',
          '<b>Charts last</b>, folded behind a click box, so the page opens on facts rather than graphs.',
          'Every answer is a click box, never a dropdown. <b>Staff never see their own file.</b>'] }
      ],
      what: 'How each person is doing, daily and weekly: who came and when, who was absent and why, the manager\u2019s own rubric, and what the portal itself recorded of their output.',
      who: 'Management, Ops Head and Team Leads', source: 'The day log, the weekly review, and the portal\u2019s own output figures',
      flow: [
        { k: 'auto', t: 'The day log fills itself from the clock-ins', d: 'The \u201cStart office working\u201d button is what records who came and at what time.' },
        { k: 'person', t: 'Lateness, absence and sickness are recorded with their paper', d: 'A sick note or a leave letter is attached to the day it belongs to \u2014 not kept in somebody\u2019s messages.' },
        { k: 'person', t: 'Once a week the rubric is answered', d: 'Every answer is a click box with its points on it. The week\u2019s attendance and the portal\u2019s own output figures sit beside the rubric while you answer it.' },
        { k: 'auto', t: 'The score is worked out in three stated parts', d: 'Rubric 50% (the manager\u2019s judgement) \u00b7 Attendance 25% (from the day log) \u00b7 Output 25% (tasks on time, reports filed, hunts approved). Each part is shown separately as well as combined.' },
        { k: 'check', t: 'A part is missing?', d: 'It never drags anybody down.',
          outs: [ { a: 'Missing part', b: 'the weights re-balance over what is known' }, { a: 'All three present', b: '50 / 25 / 25' } ] },
        { k: 'stop', t: 'Nobody reads their own file', d: 'A person\u2019s score, trend, attendance record, documents, warnings and praise are open to Management, the Ops Head and Team Leads only.' }
      ],
      bullets: [
        { h: 'The score, 0 to 100', items: [
          '<b>Rubric 50%</b> \u2014 the manager\u2019s judgement, answered as click boxes.',
          '<b>Attendance 25%</b> \u2014 straight out of the day log, not from memory.',
          '<b>Output 25%</b> \u2014 what the portal itself recorded: tasks finished on time, reports filed, hunts approved.',
          'A missing part <b>never lowers a score</b>; the weights re-balance over what is known.' ] },
        { h: 'What the page holds', items: [
          '<b>Day log</b> \u2014 who came, when, how late, who was absent and why, with the document attached.',
          '<b>Weekly review</b> \u2014 the rubric, with the week\u2019s attendance and output beside it.',
          '<b>People</b> \u2014 one file per person: score, trend, attendance, documents, warnings, praise.',
          '<b>Records</b> \u2014 the late register, the absence register, the documents, the warnings.',
          '<b>Charts last</b>, folded behind a click box, so the page opens on facts rather than graphs.' ] }
      ] },

    { key: 'alerts', label: 'Alerts centre', checked: '21 Dec 2026',
      detail: [
        { h: 'Triage, in order', items: [
          '<b>CRITICAL</b> first \u2014 something is broken now, and the letter names the day and the numbers.',
          'Then look for a <b>repeat</b>: the same letter three nights running is a failing job, not three incidents.',
          'Act, then resolve. Resolving without acting hides it from everybody.',
          'A row that comes back marked pending is normal \u2014 the agent has not rebuilt yet.',
          'If the board is suspiciously empty, check sync health: no letters can also mean no checks ran.'] },
        { h: 'The words, exactly as the workbook writes them', rows: [
          ['CRITICAL', 'Red. Something is broken now.'],
          ['WARNING', 'Orange.'], ['REMINDER', 'A clock has run out.'],
          ['INFO', 'Blue \u2014 for the record.'],
          ['ALARM', 'The §8.7 row type.'],
          ['An unknown severity', 'Still renders as itself \u2014 the server\u2019s own rank decides the dot, so nothing is forced into a word we already knew.'] ] },
        { h: 'Rules that catch people out', items: [
          '<b>Status alone decides what is on the board.</b> The resolved date is printed as information and is never read as a state \u2014 rows carry one while still active.',
          'The portal cannot write the alerts tab directly; resolving sets the status on the readable copy and <b>records who did it</b>.',
          'A row you have resolved <b>stays on screen, marked pending</b>, until the agent rebuilds \u2014 it never vanishes under the person who just clicked it.',
          'Every KPI card is one the server sent; not a single metric name is written into the page, so a new metric appears by itself.',
          'Rates arrive as the workbook stores them and are shown as percentages; money is rounded once, at the end.'] }
      ],
      what: 'Every letter the system has written \u2014 what broke, on which day, with the numbers \u2014 and who has dealt with it.',
      who: 'Management and Ops Head', source: 'The alerts workbook, refreshed every 15 minutes',
      flow: [
        { k: 'auto', t: 'A check fails and writes a letter', d: 'Most come from the nightly battery at 02:00 UK; the rest from the hourly watches \u2014 an order unprocessed too long, an account gone quiet, a backup that did not land.' },
        { k: 'auto', t: 'The letter keeps its own words', d: 'CRITICAL, WARNING, REMINDER, INFO, ALARM are printed exactly as the workbook wrote them. A severity nobody has seen before still appears as itself rather than being forced into a known one.' },
        { k: 'person', t: 'You act on it \u2014 and only then resolve it', d: '\u201cResolve all of this type\u201d exists for a flood of the same letter, not for tidying the screen.' },
        { k: 'check', t: 'Resolved, but still on the screen?', d: 'That is deliberate.',
          outs: [ { a: 'The agent has not rebuilt it yet', b: 'it stays, marked as pending, rather than vanishing under you' }, { a: 'Rebuilt', b: 'it leaves the board' } ] },
        { k: 'stop', t: 'Only the status decides what is on the board', d: 'A resolved date is printed as information and is never read as a state \u2014 rows carry one while still active, and believing it would hide live problems.' }
      ],
      bullets: [
        { h: 'Rules of the board', items: [
          'The severity words are the <b>workbook\u2019s own</b> and are never rewritten into portal language.',
          '<b>Status alone</b> decides what appears. The resolved date is information, not a state.',
          'The portal cannot write the alerts tab directly \u2014 resolving sets the status on the readable copy and <b>records who did it</b>.',
          'A row you have resolved <b>stays on screen marked pending</b> until the agent rebuilds, so nothing disappears under the person who just clicked it.' ] },
        { h: 'The KPI cards beside it', items: [
          'Every card drawn is one the server sent \u2014 not a single metric name is written into the page, so a new metric appears by itself.',
          'Rates arrive as the workbook stores them and are shown as percentages; money is rounded once, at the end.' ] },
        { h: 'Where the letters come from', items: [
          'The <b>02:00 battery</b>: books against orders, the 0.8 profit law, stuck syncs, dead account feeds, ads against eBay\u2019s official report, fee sanity, duplicates, future-dated rows, zero-priced listings.',
          'The hourly watches: unprocessed orders past one working day, dark accounts, late deliveries, stock, standards, a missing backup past 26 hours.' ] }
      ] },

    { key: 'deptTasks', label: 'Department task boards', checked: '21 Dec 2026',
      detail: [
        { h: 'What raises work on each board', rows: [
          ['Advertising', 'Waste rows, went-negative signals, revisions falling due, campaigns with gaps or doubles.'],
          ['Orders', 'Unprocessed orders past one UK working day, missing supplier links, replacement fulfilment.'],
          ['Listings', 'New-listing jobs, corrections sent back, 72-hour and 7-day revisions, go-live follow-ups.'],
          ['Hunting', 'Hunts sent back for revision, missing product links, approved items waiting to be sent.'],
          ['CS', 'Cases needing an answer, refunds approved and waiting to be recorded, replacements to raise.'] ] },
        { h: 'Who lands where', rows: [
          ['Product Hunter', 'Hunting tasks'], ['Order Processor', 'Order tasks'],
          ['Advertising Manager', 'Advertising tasks'], ['Item Lister', 'Listing tasks'],
          ['CS', 'CS tasks'], ['Management / Ops Head', 'The live Business overview'] ] },
        { h: 'Worth knowing', items: [
          'The board is the <b>first entry of its department</b> in the sidebar, so a person opens the portal on their own work.',
          'The same job appears on your own <b>My tasks</b> \u2014 it is one task seen from two sides, never two lists to clear.'] }
      ],
      what: 'The first page of every department \u2014 Advertising tasks, Order tasks, Listing tasks, Hunting tasks, CS tasks. The same board, filled with that department\u2019s own work.',
      who: 'Everyone, on their own department\u2019s board', source: 'The task store',
      flow: [
        { k: 'auto', t: 'Your department decides where you land', d: 'A Product Hunter lands on Hunting tasks, an Order Processor on Order tasks, an Advertising Manager on Advertising tasks, and so on. Management lands on the Business overview instead.' },
        { k: 'auto', t: 'The board holds every open job of that department', d: 'Assigned by a person or raised by a rule, with who holds it and how long it has been sitting.' },
        { k: 'person', t: 'You pick one up and finish it', d: 'Or hand it back with a reason \u2014 a task moves, it never quietly disappears.' },
        { k: 'stop', t: 'One board per department, never two lists of the same work', d: 'What is on your own My tasks is the same job seen from your side.' }
      ],
      bullets: [
        { h: 'The five boards', items: [
          '<b>Advertising tasks</b> \u00b7 <b>Order tasks</b> \u00b7 <b>Listing tasks</b> \u00b7 <b>Hunting tasks</b> \u00b7 <b>CS tasks</b>.',
          'Each is the first entry of its department in the sidebar, so a person opens the portal on their own work.' ] }
      ] },

    { key: 'approvals', label: 'Pending approvals', checked: '21 Dec 2026',
      detail: [
        { h: 'Before you approve', items: [
          'Read what the refusal would cost: an approval becomes somebody\u2019s <b>task immediately</b>, and a refund or replacement spends money.',
          'A hunt is judged against the <b>\u00a34 profit principle</b>; keywords against the competitor list; a refund against the order\u2019s own earning.',
          'New staff: the role and shift you set here are the only thing deciding what that person can open.',
          'If you are not the right person to judge it, return it with the reason rather than approving to clear the list.'] },
        { h: 'How the gate behaves', rows: [
          ['Order', 'Oldest first, always.'],
          ['A tile', 'Is the count of the list it opens \u2014 press one saying eleven and eleven rows open.'],
          ['An approval granted', 'Becomes somebody\u2019s task at once; it is never just a tick.'],
          ['A return', 'Always carries its reason, so the work comes back fixable rather than guessed at.'] ] },
        { h: 'What comes through this one gate', items: [
          'Hunts \u00b7 keyword research \u00b7 refunds \u00b7 replacement orders \u00b7 new staff \u00b7 listing corrections \u00b7 potential-CPC nominations.',
          'Oldest first, always \u2014 so nothing is approved merely because it sits near the top.',
          'A tile\u2019s number <b>is</b> its list: press a tile saying eleven and eleven rows open. The count and the list are one read.'] }
      ],
      what: 'One list of everything waiting on a decision, oldest first, decided without leaving the page.',
      who: 'Whoever may approve that kind of thing', source: 'Every approval queue in the system, merged',
      flow: [
        { k: 'auto', t: 'Every kind of approval lands in one list', d: 'Hunts, keywords, refunds, replacements, new staff, listing corrections \u2014 one gate, not six screens.' },
        { k: 'auto', t: 'Oldest first', d: 'So nothing is approved simply because it is near the top.' },
        { k: 'person', t: 'You decide in place', d: 'Approve or return, with a reason on a return.' },
        { k: 'auto', t: 'Each tile is the count of the list it opens', d: 'If a tile says eleven, pressing it shows eleven rows. The tile and the list can never disagree.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'A tile\u2019s number IS its list \u2014 the same read answers both.',
          'An approval becomes somebody\u2019s task the moment it is given; it is never just a tick.',
          'A return always carries the reason, so the work comes back fixable rather than guessed at.' ] }
      ] },

    { key: 'reports', label: 'My reports', checked: '21 Dec 2026',
      detail: [
        { h: 'What the grid tells Management', rows: [
          ['A gap in a row', 'A checkpoint missed \u2014 and it stays missed; it does not roll into the next one.'],
          ['The golden shift line', 'Marks the shift boundary, so a late filing is visible as late rather than merely present.'],
          ['The value-addition line', 'The one field worth reading properly \u2014 counts say activity, this says contribution.'] ] },
        { h: 'How reporting runs', rows: [
          ['Cadence', 'Four-hourly through the shift (it was two-hourly until 25 September).'],
          ['What you file', 'The counts for your department, and the value-addition line \u2014 what you added, not what you touched.'],
          ['The labels', 'Count fields, the prompt and the grid legend all come from the server, so a change to the rules shows up here by itself.'],
          ['A missed checkpoint', 'Stays visible as missed. It does not roll into the next one.'] ] }
      ],
      what: 'The report each person files through the day, and the grid that shows who has filed.',
      who: 'Everyone has their own; Management sees the grid', source: 'The reporting checkpoints',
      flow: [
        { k: 'auto', t: 'Checkpoints come round through the shift', d: 'Four-hourly. Your page shows which are due, which are in and which are missed.' },
        { k: 'person', t: 'You file what you did', d: 'The counts, and the value-addition line \u2014 what you actually added, not just what you touched.' },
        { k: 'auto', t: 'Every label on the page comes from the server', d: 'The count fields, the prompt and the grid legend are never written into the screen, so a change to the reporting rules appears here by itself.' },
        { k: 'auto', t: 'Management reads the grid', d: 'Everybody\u2019s filings in one picture, with the shift line.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Reports are <b>four-hourly</b> through the shift.',
          'The fields are the server\u2019s, never this page\u2019s \u2014 nothing here can drift from the rules.',
          'A missed checkpoint stays visible as missed; it does not roll up into the next one.' ] }
      ] },

    { key: 'deptBoard', label: 'Departments', checked: '21 Dec 2026',
      detail: [
        { h: 'What a rising count means', items: [
          'One department climbing while others hold \u2192 a person is off, or a rule is raising work faster than it is cleared.',
          'Every department climbing \u2192 look at the feeds, not the people; something upstream is raising work wrongly.',
          'The 15-minute cross-check disagreeing \u2192 trust neither number until Truth Check says which path is wrong.'] },
        { h: 'The rules', rows: [
          ['A tile equals its list', 'A tile saying 23 opens 23 rows. No tile is a separate calculation.'],
          ['The cross-check', 'Every 15 minutes a separately written query counts the same thing a different way.'],
          ['If they disagree', 'The page says so instead of picking one \u2014 and it is visible on Truth Check.'],
          ['Where it lives', 'One of the three tabs of the Management desk, with Waiting on you and the queues.'] ] }
      ],
      what: 'How much open work each department is carrying, counted independently and checked against itself.',
      who: 'Management and Ops Head', source: 'The Engine\u2019s task register',
      flow: [
        { k: 'auto', t: 'Open work is counted per department', d: 'Straight from the register, not from anybody\u2019s sheet.' },
        { k: 'auto', t: 'Every 15 minutes the count is checked against a second sum', d: 'A separately written query counts the same thing a different way. If the two disagree, the page says so instead of picking one.' },
        { k: 'person', t: 'You press a department and its work opens', d: 'The tile and the list are the same read \u2014 a tile that says 23 opens 23 rows.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>A tile equals its list.</b> No tile is a separate calculation.',
          'The cross-check runs every <b>15 minutes</b> and is visible on Truth Check.',
          'Management desk holds this as one of its three tabs, with Waiting on you and the queues.' ] }
      ] },

    { key: 'accountReport', label: 'Account report', checked: '21 Dec 2026',
      detail: [
        { h: 'Reading an account honestly', items: [
          '<b>Coverage first.</b> If the range is only part covered, every total under it is part of a month, not a month.',
          '<b>Sold (sheet) against Sold (API).</b> A gap between them means the book is behind eBay, not that sales fell.',
          '<b>Late now</b> is a live figure \u2014 it moves while you read, and it is the one that costs the account its standards.',
          'The rating block is eBay\u2019s verdict, not ours; it is what decides fee discounts and visibility.'] },
        { h: 'Every figure on it', rows: [
          ['Sold', 'The register\u2019s sheet figure, with eBay\u2019s own API figure as a sub-line under it.'],
          ['Actual profit', 'The sum of raw profit for the range.'],
          ['VAT to HMRC', 'What is owed on the range.'],
          ['Margin \u00b7 AliExpress cost', 'As registered metrics, same definition everywhere.'],
          ['Coverage', 'How much of the range actually has data \u2014 printed, so a short total is never read as a whole one.'],
          ['Late now', 'What is running late at this moment.'],
          ['Rating', 'eBay\u2019s own seller-standards verdict for the account.'] ] },
        { h: 'Worth knowing', items: [
          'Every number is a <b>registered metric</b>: one definition, used by every page that shows it.',
          'The chart draws daily sold bars with the actual-profit line across them.',
          'Advertising keeps its own panel here until the ads register is merged in.'] }
      ],
      what: 'One account, one date range, every number that matters, with eBay\u2019s own rating of that account beside it.',
      who: 'Management and Ops Head', source: 'The metric register \u2014 one agreed definition per figure',
      flow: [
        { k: 'person', t: 'You pick an account and a range', d: 'Everything below answers for exactly that.' },
        { k: 'auto', t: 'Each figure is a registered metric', d: 'Sold (with eBay\u2019s own figure under it), actual profit, VAT owed, margin, AliExpress cost, how much of the range the data covers, and what is late right now.' },
        { k: 'auto', t: 'eBay\u2019s seller standards sit beside the money', d: 'Their rating of the account, in their words.' },
        { k: 'auto', t: 'The chart draws sold bars with the profit line across them', d: 'Days are the working days the team keeps.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Every number is a <b>registered metric</b>: one definition, used by every page that shows it.',
          '<b>Coverage</b> is printed \u2014 if part of the range has no data, you are told rather than shown a smaller total as if it were whole.',
          'Advertising keeps its own panel here until the ads register is merged in.' ] }
      ] },

    { key: 'accountHealth', label: 'Account health', checked: '21 Dec 2026',
      detail: [
        { h: 'What a quiet account actually means', items: [
          'Sold this week but silent <b>18 hours</b> \u2192 a dead token or a collapsed feed, not a quiet market. The nightly battery rings for exactly this.',
          'A whole account dark for days \u2192 check its ads are running and its listings are live before looking at the market; ABRT went dark on 1 December with 11 active ads against 44 paused.',
          'One feed stale, the rest fine \u2192 the sentinel re-runs a nightly job past 26 hours; if it has not, the job is failing, not missing.'] },
        { h: 'What is on each row', rows: [
          ['Live figures', 'Read from the Engine\u2019s own copy of eBay, not from a sheet.'],
          ['Last night\u2019s snapshot', 'Sits behind every figure, so you see direction as well as level.'],
          ['A feed not answering', 'Shown as not answering \u2014 never as a zero.'],
          ['Who may open it', 'Management and the Ops Head only; account totals live here.'] ] },
        { h: 'How to use it', items: [
          'This is the <b>first page to open</b> when anything anywhere looks wrong.',
          'Each account is read <b>live from the Engine</b>, with last night\u2019s snapshot behind each figure so you see direction as well as level.',
          'A feed that has not answered is shown as not answering \u2014 never as a zero.',
          'Account totals live here, so the server keeps the page to Management and the Ops Head alone.'] }
      ],
      what: 'One row per selling account with the handful of figures Management actually checks, and last night\u2019s trend behind each.',
      who: 'Management and Ops Head only', source: 'Live from the Engine, with the nightly snapshot behind it',
      flow: [
        { k: 'auto', t: 'Each account is read live', d: 'Not from a sheet \u2014 from the Engine\u2019s own copy of eBay.' },
        { k: 'auto', t: 'Last night\u2019s snapshot sits behind every figure', d: 'So you see the direction, not only the level.' },
        { k: 'check', t: 'Something looks wrong anywhere in the portal?', d: 'This is the first page to open.',
          outs: [ { a: 'An account is quiet or failing', b: 'it shows here first' }, { a: 'All green', b: 'the problem is on the page, not the feed' } ] },
        { k: 'stop', t: 'Account totals live here', d: 'The server keeps it to Management and the Ops Head; no other role is sent the page.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Live read first, snapshot second \u2014 the trend never replaces today.',
          'A feed that has not answered is shown as not answering, never as a zero.' ] }
      ] },

    { key: 'vatBreakdown', label: 'VAT breakdown', checked: '21 Dec 2026',
      detail: [
        { h: 'Judgement calls this page settles', items: [
          'Whether a listing is worth keeping: raw profit per unit after the 0.8 and after CPC \u2014 not margin on the sale price.',
          'Whether advertising is affordable on it: the CPC line against the raw profit line, per unit.',
          'What is actually owed: VAT to HMRC is a separate line, not a share of profit.',
          'Why two screens differ by a little on a live day: fees that have not landed, shown here as the lines that are still moving.'] },
        { h: 'The waterfall, line by line', rows: [
          ['Sale price', 'What the buyer paid.'],
          ['\u2212 eBay\u2019s real fees', 'Final value fee, per-order fee, regulatory charge, general-campaign ad fee, VAT on all of them.'],
          ['= Order earning', 'The honest top line.'],
          ['\u2212 AliExpress cost', 'What the supplier was paid.'],
          ['\u00d7 0.8', '20% VAT owed on the sale less the 20% reclaimed on the cost.'],
          ['\u2212 CPC ad fees', 'Ex VAT.'],
          ['= Raw profit', 'Then minus returns gives actual profit.'] ] },
        { h: 'Why the page exists', items: [
          'A profit figure with no visible arithmetic is a figure nobody can check.',
          'The same law runs on the Business overview, Sales analysis and every account page \u2014 this is where you watch it work.'] }
      ],
      what: 'The whole profit law laid out as a waterfall \u2014 every line a live number, so the calculation can be read rather than trusted.',
      who: 'Management and Ops Head', source: 'The profit brain, for any range, one account or all',
      flow: [
        { k: 'person', t: 'You choose the range and the account', d: 'Collective or one.' },
        { k: 'auto', t: 'The sum is drawn line by line', d: 'Sale price, eBay\u2019s real fees, order earning, AliExpress cost, the 0.8 VAT net, CPC ad fees, returns \u2014 each a live figure, in order.' },
        { k: 'auto', t: 'VAT to HMRC is shown on its own', d: '20% owed on the sale less the 20% reclaimed on the cost \u2014 which is what the 0.8 in the profit law is.' },
        { k: 'stop', t: 'No step is hidden', d: 'The page exists because a profit figure with no visible arithmetic is a figure nobody can check.' }
      ],
      bullets: [
        { h: 'The law, in order', items: [
          '<b>Order earning</b> = sale price \u2212 eBay\u2019s real fees.',
          '<b>Raw profit</b> = 0.8 \u00d7 (order earning \u2212 AliExpress cost) \u2212 CPC ad fees ex VAT.',
          '<b>Actual profit</b> = raw profit \u2212 returns.',
          'The same law runs on the Business overview, Sales analysis and every account page \u2014 this page is where you watch it work.' ] }
      ] },

    { key: 'itemRisk', label: 'Product Returns', checked: '21 Dec 2026',
      detail: [
        { h: 'What to do with a pinned product', items: [
          'More than 5 returns \u2192 read the reasons together. One fault repeating is a supplier problem; mixed reasons are usually a listing problem.',
          'More than 5 not-received \u2192 look at the courier and the route on <b>eBay Live Tracking</b> before refunding; a slow lane is not a lost parcel.',
          'More than 10 late \u2192 that is a dispatch-time problem, and it costs the account its standards before it costs the margin.',
          'The decision is about the <b>product</b>: end it, change its supplier on Supplier sourcing, or correct its listing.'] },
        { h: 'The alert lines', rows: [
          ['More than 5 returns', 'On one product \u2014 pinned red for a management decision.'],
          ['More than 5 not-received', 'Same.'],
          ['More than 10 late-tracking orders', 'Same.'],
          ['Windows', 'Today \u00b7 yesterday \u00b7 7 days \u00b7 30 days \u00b7 all time.'],
          ['Folding', 'Products are folded across accounts <b>by title</b> \u2014 the same product on six shops carries six item numbers.'] ] },
        { h: 'The three boards', items: [
          '<b>Returns</b> \u2014 item to item, with the buyer\u2019s own reason inline.',
          '<b>Item not received</b> \u2014 the same for parcels buyers say never came.',
          '<b>Late orders</b> \u2014 what is running past its promise.',
          'The decision is about the <b>product</b>, not the single order \u2014 that is the whole point of the page.'] }
      ],
      what: 'Three boards on one screen: what is being returned, what buyers say never arrived, and what is running late \u2014 product by product.',
      who: 'Management, Ops Head, CS', source: 'The returns, cases and tracking feeds',
      flow: [
        { k: 'auto', t: 'Products are folded across accounts by their title', d: 'The same product listed on six shops has six item numbers; judging them apart would hide the real problem.' },
        { k: 'person', t: 'You pick a window', d: 'Today, yesterday, 7 days, 30 days, or all time. The reasons are shown on the row, not behind a click.' },
        { k: 'check', t: 'Has a product crossed a line?', d: 'Then it is pinned red at the top for a decision.',
          outs: [ { a: 'More than 5 returns, or more than 5 not-received, or more than 10 late', b: 'pinned red for a management decision' }, { a: 'Under', b: 'listed normally' } ] },
        { k: 'person', t: 'You decide what happens to the product', d: 'Not to the single order \u2014 the point of the page is the product.' }
      ],
      bullets: [
        { h: 'The three boards', items: [
          '<b>Returns</b> \u2014 item to item, with the buyer\u2019s reason.',
          '<b>Item not received</b> \u2014 the same, for parcels buyers say never came.',
          '<b>Late orders</b> \u2014 what is running past its promise.' ] },
        { h: 'The alert lines', items: [
          'More than <b>5 returns</b>, more than <b>5 not-received</b>, or more than <b>10 late-tracking</b> orders on one product pins it red.',
          'Folding by title is deliberate: a duplicated listing carries a different id per shop.' ] }
      ] },

    { key: 'productSourcing', label: 'Product sourcing & profit', checked: '21 Dec 2026',
      detail: [
        { h: 'What to settle before you leave the page', items: [
          'Is the main supplier still live, and at what cost today?',
          'What has the cost done across the past orders \u2014 drifting, or one jump?',
          'Does the listing still clear the profit floor at today\u2019s cost?',
          'If not: cheaper supplier first, price revision second, end it third.'] },
        { h: 'What it answers', rows: [
          ['Where do we buy it', 'The suppliers, their costs, the order history.'],
          ['What does it earn', 'Per unit, by the profit law, for that listing alone.'],
          ['The address', '#productSourcing/&lt;item id&gt; \u2014 so a tab keeps its own listing and the link can be handed to a colleague.'],
          ['Who may open it', 'Management, Ops Head and Pricing \u2014 enforced by the server, so the page cannot show more than it is handed.'] ] },
        { h: 'Worth knowing', items: [
          'It is the same single read as the Price revision item card \u2014 one read, two places, never two versions of the truth.',
          'This is the page you open when somebody says an item number out loud.'] }
      ],
      what: 'One listing, one screen, two questions: where do we buy it, and what does it earn.',
      who: 'Management, Ops Head, Pricing', source: 'The same Engine read the Price revision card uses',
      flow: [
        { k: 'person', t: 'Somebody says an item number out loud', d: 'This is the page you open. The number travels in the address, so a tab keeps its own listing and the link can be handed to a colleague.' },
        { k: 'auto', t: 'Where we buy it', d: 'The suppliers, the costs, the order history.' },
        { k: 'auto', t: 'What it earns', d: 'Per unit, by the profit law, for that listing alone.' },
        { k: 'stop', t: 'Profit per unit is on the page, so the roles are tight', d: 'Management, Ops Head and Pricing \u2014 and the server enforces it, so the page cannot show more than it is handed.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Same answer as the Price revision item card \u2014 one read, two places, never two versions of the truth.',
          'The item number lives in the address (<b>#productSourcing/&lt;item id&gt;</b>), so links are shareable.' ] }
      ] },

    { key: 'truthCheck', label: 'Truth Check', checked: '21 Dec 2026',
      detail: [
        { h: 'What each result means', rows: [
          ['Both paths match', 'The figure can be quoted. It is evidence.'],
          ['Paths differ', 'Do not pick one. The gap itself is the finding \u2014 it has caught real faults before.'],
          ['Penny audit fails', 'Rounding is being applied twice somewhere, or a fee is counted in two places.'],
          ['Sync health red', 'The numbers may agree and both be stale \u2014 which is why this sits on the same page.'] ] },
        { h: 'How the verification works', rows: [
          ['Path A', 'The figure as every page reads it.'],
          ['Path B', 'The same figure worked out again by separately written code.'],
          ['They match', 'The figure is evidence, not a claim.'],
          ['They differ', 'Both numbers are shown with the gap \u2014 neither is quietly preferred.'],
          ['The penny audit', 'Money is reconciled to the penny, not to the pound.'],
          ['Sync health', 'Whether each feed actually ran \u2014 so two matching stale numbers cannot pass as healthy.'] ] },
        { h: 'When to open it', items: [
          'When a figure is disputed. It answers with evidence rather than with another dashboard.',
          'A number that agrees with itself proves nothing; two independent paths do.'] }
      ],
      what: 'The page that checks the other pages. Every registered figure is computed a second time, independently, and the two answers are put side by side.',
      who: 'Management only', source: 'Two separate calculations of the same thing',
      flow: [
        { k: 'auto', t: 'Path A: what the pages show', d: 'The figure as every screen reads it.' },
        { k: 'auto', t: 'Path B: a separately written recompute', d: 'The same figure worked out again by different code, so a shared mistake cannot agree with itself.' },
        { k: 'check', t: 'Do they match?', d: 'To the penny.',
          outs: [ { a: 'Match', b: 'the figure is evidence, not a claim' }, { a: 'Differ', b: 'the gap is shown with both numbers \u2014 neither is quietly preferred' } ] },
        { k: 'auto', t: 'Sync health sits beside it', d: 'Whether each feed actually ran, so a matching pair of stale numbers cannot pass as healthy.' }
      ],
      bullets: [
        { h: 'Why it exists', items: [
          'A number that agrees with itself proves nothing. <b>Two independent paths and a penny audit</b> do.',
          'Open it when a figure is disputed \u2014 it answers with evidence rather than with another dashboard.' ] }
      ] },

    { key: 'staffAdmin', label: 'Staff & accounts', checked: '21 Dec 2026',
      detail: [
        { h: 'Before you remove somebody', items: [
          'Remove <b>deactivates</b> and keeps the archive \u2014 nobody is erased.',
          'The handover moves their open work in one click; without it the tasks are orphaned where nobody sees them. In December this moved 23 tasks for one person and 58 listing revisions for another.',
          'Check the eBay accounts they held links for: connection health must still read <b>4/4</b> afterwards.'] },
        { h: 'The lifecycle', rows: [
          ['Approve or add', 'Role and shift are set here \u2014 and that is the only thing deciding what a person can open.'],
          ['Edit anyone', 'Role, shift, department.'],
          ['Remove', '<b>Deactivates</b> \u2014 walks the offboarding checklist and hands over their open work in one click.'],
          ['Removed staff', 'Keep their archive. Nobody is erased.'],
          ['eBay accounts', 'Each with its four sheet links and <b>4/4 connection health</b> \u2014 anything less names which one is down.'] ] },
        { h: 'Worth knowing', items: [
          'Offboarding has been used in anger: 23 open tasks moved in December when one person left, 58 listing revisions when another did.',
          'Every read this screen needs is fired in one tick, so the slow backend load is paid once rather than five times.'] }
      ],
      what: 'Who works here and what they may open, plus the eBay accounts and whether each is properly connected.',
      who: 'Management and Ops Head', source: 'The staff register and the account connections',
      flow: [
        { k: 'person', t: 'A new person is approved, or added directly', d: 'Their role and shift are set here \u2014 and that is what decides every page they will see.' },
        { k: 'person', t: 'Somebody leaves: Remove', d: 'Remove deactivates. It walks the offboarding checklist and hands over their open work in one click, so nothing is orphaned.' },
        { k: 'auto', t: 'Removed people keep their archive', d: 'They are deactivated, never erased.' },
        { k: 'auto', t: 'Each eBay account shows its four links and its connection health', d: 'Four out of four, or it tells you which one is down.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>Remove means deactivate</b>, with the checklist and the handover \u2014 not delete.',
          'Role and shift here are the only thing that decides what a person can open.',
          'Account connection health is <b>4/4 or it is a problem</b>.' ] }
      ] },

    { key: 'adSignals', label: 'Advertising signals', checked: '21 Dec 2026',
      detail: [
        { h: 'Acting on one', items: [
          'A signal is a <b>prompt, not a verdict</b> \u2014 open the listing before you pause anything.',
          'Acknowledging clears it for you only; a colleague still has theirs.',
          'Went-negative signals for the day can be acknowledged with a note, which is what the next person reads.'] },
        { h: 'How a signal behaves', rows: [
          ['Where it sits', 'Above the greeting, in alert styling \u2014 signals are meant to be the loudest thing on a screen.'],
          ['How it leaves', 'When <b>that person</b> acknowledges it \u2014 not when anybody does.'],
          ['Money rows', 'Served only to profit-cleared roles; a lister gets the same card with counts and reasons and no money keys at all.'],
          ['An unknown item', 'The signal carries the listing\u2019s <b>title</b> instead of a number \u2014 and is shown as a title, never dressed up as one.'] ] }
      ],
      what: 'The loud ones. What the advertising feed wants somebody to look at today, pinned until a person acknowledges it.',
      who: 'Advertising, Management, Ops Head', source: 'The signals feed',
      flow: [
        { k: 'auto', t: 'A signal is raised', d: 'Something moved far enough to be worth a person\u2019s eyes.' },
        { k: 'auto', t: 'It is pinned above everything', d: 'Signals are meant to be the loudest thing on a screen, so they sit above the greeting, not below the charts.' },
        { k: 'person', t: 'You acknowledge it', d: 'And only then does it come down \u2014 for you.' },
        { k: 'stop', t: 'Money is shown only to roles cleared for money', d: 'The server decides that before the card is sent; a lister gets the same card with counts and reasons and no money at all, laid out so the rows are absent rather than empty.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'A signal stays until <b>that person</b> acknowledges it.',
          'Where the item number is unknown the signal carries the listing\u2019s <b>title</b> instead \u2014 and it is shown as a title, never dressed up as a number.' ] }
      ] },

    { key: 'adtoolStopped', label: 'Activated and stopped', checked: '21 Dec 2026',
      detail: [
        { h: 'What to look for', items: [
          'A stop you did not make, marked <b>seen on eBay</b> \u2192 somebody changed it in Seller Hub; the sync cannot say who.',
          'A start and a stop on the same listing the same day \u2192 a rule and a person fighting, or two people.',
          'Nothing at all on a busy day \u2192 the sender may be off for that account; check live apply.'] },
        { h: 'Rules of the page', rows: [
          ['One calculation, shown twice', 'Started and stopped are two readings of the same actions, so the halves cannot disagree.'],
          ['Which days', 'Today and the day before; the 14-day strip or the date box opens any other day \u2014 and the day before always comes with it.'],
          ['Who made the change', 'Every row says whether the tool made it or it was <b>seen on eBay</b>. The sync cannot know who changed something by hand, so it never guesses.'],
          ['Read-only', 'Nothing here is ever sent to eBay.'],
          ['No profit', 'Above item level \u2014 this page deals in stops, starts, spend, units and hours.'] ] }
      ],
      what: 'What was started and what was stopped on a given UK day, side by side.',
      who: 'Advertising, Management, Ops Head', source: 'The change log, read against eBay',
      flow: [
        { k: 'auto', t: 'The day is read twice from the same figures', d: 'Started and stopped are two readings of one set of actions, so the two halves can never disagree with each other.' },
        { k: 'person', t: 'You open today and the day before', d: 'The 14-day strip and the date box open any other day \u2014 and the day before it always comes with it.' },
        { k: 'auto', t: 'Each change says who made it', d: 'What the tool did, and what was simply seen on eBay. The sync cannot know who changed something on eBay by hand, so it never guesses \u2014 it says which of the two it is, on the page.' },
        { k: 'stop', t: 'Read-only', d: 'Nothing here is ever sent to eBay, and no profit above item level appears \u2014 this page deals in stops, starts, spend, units and hours.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Started and stopped are <b>one calculation shown twice</b>.',
          'Every row says whether the change was <b>ours</b> or <b>seen on eBay</b>.',
          'Loss is the only thing drawn in the loss colour; nothing else borrows it.' ] }
      ] },

    { key: 'adtoolPeak', label: 'Peak time listings', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging a peak candidate', items: [
          'Look at the money it spends <b>outside</b> its own hours \u2014 that is the whole saving.',
          'A listing that sells across the day is not a peak listing, however strong its best hour looks.',
          'Putting it on management\u2019s list is what makes it real: suggestions are never acted on.',
          'With live apply off, the row records what would have been sent \u2014 useful for a week\u2019s evidence before switching on.'] },
        { h: 'How the switching works', rows: [
          ['System suggested', 'Every advertised listing whose units land mostly in one part of the day, with the money it spends outside that part.'],
          ['Management\u2019s list', 'The list the team keeps by hand \u2014 and the <b>only</b> list the system acts on.'],
          ['At the start of the hours', 'The ad goes ACTIVE. At the end it goes PAUSED.'],
          ['Live apply on', 'The change is sent to eBay.'],
          ['Live apply off', 'Nothing is sent \u2014 it is recorded as what <b>would</b> have been sent, and the row says so in plain words.'],
          ['The hours', 'Picked from boxes, never typed; the page shows the exact text it will send.'],
          ['The campaign', 'You may name which campaign the hours switch \u2014 the picker offers only the running CPC campaigns that listing has an ad in. Left alone it means all of them.'],
          ['Thresholds', 'Printed from the live settings the answer carries, never typed into the page.'] ] },
        { h: 'The three views', items: [
          '<b>Morning</b> 09\u201313 \u00b7 <b>Evening</b> 17\u201322 \u00b7 <b>All day</b> \u2014 the same hours the seventeen advertising rules use.'] }
      ],
      what: 'Listings that sell mostly in one part of the day, and the list the team keeps by hand \u2014 which the system switches on and off at those hours.',
      who: 'Advertising, Management, Ops Head', source: 'The hourly sales pattern and the team\u2019s own list',
      flow: [
        { k: 'auto', t: 'System suggested', d: 'Every advertised listing whose units land mostly in one part of the day, with the money it spends outside that part. The thresholds are printed from the live settings, never typed into the page.' },
        { k: 'person', t: 'Management keeps its own list', d: 'And that is the list the system acts on \u2014 not the suggestions.' },
        { k: 'auto', t: 'At the start of the hours the ad goes active; at the end it is paused', d: 'The hours are picked from boxes, never typed, and the page shows the exact text it will send.' },
        { k: 'check', t: 'Is live apply on for that account?', d: 'Switching an ad is a write to eBay, so it goes through the one sanctioned path there is.',
          outs: [ { a: 'On', b: 'the change is sent' }, { a: 'Off', b: 'nothing is sent \u2014 it is written down as what WOULD have been sent, and the row says so' } ] },
        { k: 'person', t: 'You can name the campaign the hours switch', d: 'The picker offers only the running pay-per-click campaigns that listing actually has an ad in, read from the Engine, so it cannot offer one the save would refuse. Left alone, it means every one of them.' }
      ],
      bullets: [
        { h: 'The three views', items: [
          '<b>Morning</b>, <b>Evening</b> and <b>All day</b> are the same page with its three lists.',
          'Morning hours <b>09\u201313</b>, evening hours <b>17\u201322</b> \u2014 the same hours the advertising rules use.' ] },
        { h: 'Rules', items: [
          'Only the <b>management list</b> is acted on. Suggestions are suggestions.',
          'Every row says in plain words whether it was sent or only recorded.',
          'Hours are <b>picked, not typed</b>, and the page shows the exact text it will send.' ] }
      ] },

    { key: 'marketing', label: 'Marketing', checked: '21 Dec 2026',
      detail: [
        { h: 'The trade-off to weigh', items: [
          'A sale event lifts conversion but <b>locks the listing</b>: no revision until it is taken out in Seller Hub.',
          'An event ending unnoticed removes the discount from everything in it at once \u2014 which looks exactly like a sudden sales drop.',
          'Coverage of the every-item rule is the number to judge: a partial sale is a partial result.',
          'Amna ran a markdown sale 18\u201331 December and still fell \u2014 so a sale is not a cure for a delivery-estimate problem.'] },
        { h: 'What it tracks', rows: [
          ['Every sale event', 'Name, dates, status, discount and how many listings are in it \u2014 on every account.'],
          ['Coverage', 'How far the house rule of a sale on every single item is actually kept, as a number.'],
          ['14-day eligible', 'What becomes eligible for a new event, so nothing waits in the gap.'],
          ['Ending soon', 'Warned \u2014 an event ending unnoticed quietly takes the discount off everything in it.'] ] },
        { h: 'The knock-on', items: [
          'A listing in a <b>running sale event cannot be revised</b> \u2014 eBay refuses until it is taken out in Seller Hub. That is why Supplier sourcing marks those listings locked.'] }
      ],
      what: 'Every sale event on every account, and whether the rule that every single item is in a sale is actually being kept.',
      who: 'Management, Ops Head, Advertising', source: 'eBay\u2019s own promotions',
      flow: [
        { k: 'auto', t: 'Every sale event is listed', d: 'Name, dates, status, discount and how many listings are in it.' },
        { k: 'check', t: 'Is every item covered?', d: 'The house rule is a sale on every single item.',
          outs: [ { a: 'Covered', b: 'shown as covered' }, { a: 'Not in any event', b: 'listed, so it can be added' } ] },
        { k: 'auto', t: 'The 14-day-eligible list', d: 'What becomes eligible for a new event, so nothing waits in the gap.' },
        { k: 'auto', t: 'Ending soon is warned', d: 'An event ending unnoticed quietly takes the discount off everything in it.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'A listing in a <b>running sale event cannot be revised</b> \u2014 eBay refuses until it is taken out in Seller Hub. That is why Supplier sourcing marks those listings locked.',
          'Coverage of the every-item rule is shown as a number, not an opinion.' ] }
      ] },

    { key: 'liveSplit', label: 'Live listings (advertising)', checked: '21 Dec 2026',
      detail: [
        { h: 'What the four tiles tell you', items: [
          '<b>No campaign</b> on a listing that sells \u2192 free money left on the table; Potential CPC exists for exactly this.',
          '<b>Both</b> \u2192 check it is intended; paying twice for the same click is the usual cause of a bad ROAS.',
          'A listing in <b>more than one running campaign</b> is listed under wrong advertising \u2014 that is a real fault, not a style choice.',
          'If the four stop adding up to every active listing, the page is wrong and says so \u2014 trust the warning, not the tiles.'] },
        { h: 'The four tiles that must add up', rows: [
          ['CPC only', 'Cost-per-click campaign, no pay-per-sale membership.'],
          ['General only', 'Pay-per-sale only.'],
          ['Both', 'In both kinds at once.'],
          ['No campaign', 'Advertised nowhere.'],
          ['The invariant', 'The four partition <b>every active listing exactly</b> \u2014 and the rule is printed on the page, so if they stop adding up the page says so.'] ] },
        { h: 'eBay\u2019s own words on the chips', items: [
          '<b>LIVE \u00b7 AD PAUSED \u00b7 CAMPAIGN PAUSED \u00b7 ARCHIVED \u00b7 LISTING ENDED</b> \u2014 their vocabulary, never translated into ours.',
          'A CPC membership can be paused from the chip. Paused, never ended.',
          'Wrong advertising comes from the register: listings in more than one running campaign, and listings in none.',
          'All three advertising pages are built on <b>one definition of live</b>, so they cannot drift apart.'] }
      ],
      what: 'Every active listing split four ways by how it is advertised \u2014 and the three advertising pages built on one single definition of \u201clive\u201d.',
      who: 'Advertising, Management, Ops Head', source: 'One Engine definition shared by all three pages',
      flow: [
        { k: 'auto', t: 'Four tiles that add up to every active listing', d: 'Cost-per-click only \u00b7 pay-per-sale only \u00b7 both \u00b7 no campaign. The rule that they must add up exactly is printed on the page.' },
        { k: 'auto', t: 'Campaign watch wears eBay\u2019s own words', d: 'LIVE, AD PAUSED, CAMPAIGN PAUSED, ARCHIVED, LISTING ENDED \u2014 their vocabulary, not ours.' },
        { k: 'person', t: 'A cost-per-click membership can be paused from the chip', d: 'Paused. Never ended \u2014 the standing advertising law.' },
        { k: 'auto', t: 'Wrong advertising is listed from the register', d: 'Listings in more than one running campaign, and listings in none.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'The four tiles <b>partition every active listing exactly</b> \u2014 if they stop adding up, the page is wrong and says so.',
          'All three advertising pages read <b>one definition of live</b>, so they cannot drift apart.' ] }
      ] },

    { key: 'cpc', label: 'CPC research', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging keyword research', items: [
          'Does it match what the competitor list actually shows, or what the lister hoped?',
          'Returning it with the reason is cheaper than approving weak keywords and paying for the clicks.',
          'Approved keywords ride with the listing into its first campaign, so this is the last cheap moment to fix them.'] },
        { h: 'The loop', rows: [
          ['Who researches', 'The lister, in their own workspace, with the competitor list beside them.'],
          ['Who decides', 'The keyword approver \u2014 it joins Pending approvals like every other decision.'],
          ['A return', 'Always carries its reason.'],
          ['Task lists', 'There are only two in the whole system: My tasks and Pending approvals. This page feeds them; it does not invent a third.'] ] }
      ],
      what: 'Where a lister works out the keywords for a new listing, and where those keywords are approved.',
      who: 'Listers research; the keyword approver decides', source: 'The research workspace and the approval queue',
      flow: [
        { k: 'person', t: 'The lister does the keyword research', d: 'In their own workspace, with the competitor list beside them.' },
        { k: 'person', t: 'They submit it', d: 'It becomes a pending approval, like every other decision in the portal.' },
        { k: 'check', t: 'Approved?', d: '',
          outs: [ { a: 'Approved', b: 'the keywords go forward with the listing' }, { a: 'Returned', b: 'with the reason, to be done again' } ] },
        { k: 'stop', t: 'There are only two task lists in the whole system', d: 'My tasks and Pending approvals. This page feeds them; it does not invent a third.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Keyword research is <b>approved before it is used</b>, never after.',
          'A return always carries its reason.' ] }
      ] },

    { key: 'potentialCpc', label: 'Potential CPC', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging a nomination', items: [
          '<b>15+ orders ever</b> says the listing converts without help \u2014 that is the case for spending on it.',
          'No CPC in the last 3 days means you are not reading a rebound from money already spent.',
          'Check its supplier is alive first: advertising a listing with a dead supplier buys cancellations.',
          'The rule and its numbers are printed from the Engine, so if the page and the Engine ever disagree, the page is wrong.'] },
        { h: 'The self-filling rule', rows: [
          ['15 or more', 'Completed orders ever.'],
          ['Not on CPC now', 'It is not already running a cost-per-click campaign.'],
          ['No CPC in 3 days', 'It has not been advertised in the last three days.'],
          ['Where the rule is printed from', 'The Engine\u2019s own answer, never typed into the page \u2014 so the page cannot state a rule the Engine is not running.'] ] },
        { h: 'Worth knowing', items: [
          'The self-filled list sits <b>above</b> the hand-written flow: it is a shortlist to nominate from, not a replacement for nominating.',
          'Advertising nominates \u00b7 Management decides \u00b7 and Management can switch which campaign it would go into.'] }
      ],
      what: 'Listings that have earned the right to be advertised: Advertising nominates, Management decides.',
      who: 'Advertising nominates \u00b7 Management decides', source: 'The Engine fills the shortlist itself',
      flow: [
        { k: 'auto', t: 'The Engine fills the shortlist on its own', d: 'Fifteen or more completed orders ever, not on cost-per-click now, and no cost-per-click in the last three days. The rule and its numbers are printed from the Engine\u2019s own answer, never typed into the page, so the two cannot drift apart.' },
        { k: 'person', t: 'Advertising nominates from it', d: 'The shortlist sits at the top of the page, above the hand-written flow. It is a list to nominate from, not a replacement for nominating.' },
        { k: 'person', t: 'Management decides', d: 'And can switch which campaign the listing would go into.' }
      ],
      bullets: [
        { h: 'The self-filling rule', items: [
          '<b>15+ completed orders ever</b>, <b>not on CPC now</b>, <b>no CPC in the last 3 days</b>.',
          'Printed from the Engine, so the page can never state a rule the Engine is not running.' ] }
      ] },

    { key: 'ordersBoard', label: 'All orders', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging the buckets', items: [
          '<b>Needs processing</b> is the only bucket that costs money every hour it sits.',
          '<b>Archived</b> is history \u2014 counting it as late is the most common misreading of this page.',
          'A bucket that jumps overnight is usually a status sync, not a real change; check sync health before acting.'] },
        { h: 'The buckets, and what they mean', rows: [
          ['Needs processing', 'No AliExpress order placed yet \u2014 the same test Order processing uses. Fed by the hourly sheet sweep and the portal\u2019s own add box.'],
          ['Archived', '<b>History, never late now.</b> Old orders eBay has no dispatch record for: delivered in the real world, never tracked on eBay.'],
          ['Counted how', 'Across <b>all dates</b> from the Engine\u2019s settled truth \u2014 not from day tabs, so the board does not change when a tab does.'],
          ['One-tap copy', 'The AliExpress order number, because that number is what tracking is pulled with.'] ] }
      ],
      what: 'eBay\u2019s own order-status list as a screen \u2014 every bucket counted across all dates, not just a day.',
      who: 'Management, Ops Head, Team Lead, Order Processors', source: 'The Engine\u2019s converged order truth',
      flow: [
        { k: 'auto', t: 'Every order is put in its bucket', d: 'Across all dates, from the Engine\u2019s own settled copy \u2014 not from day tabs.' },
        { k: 'auto', t: 'Needs processing is a bucket of its own', d: 'Orders with no AliExpress order placed yet. The hourly sweep of the books and the portal\u2019s own add box both feed it.' },
        { k: 'person', t: 'One tap copies the AliExpress order number', d: 'Because that number is what tracking is pulled with.' },
        { k: 'stop', t: 'Archived is history, never \u201clate now\u201d', d: 'It holds old orders eBay has no dispatch record for \u2014 delivered in the real world, never tracked on eBay. Counting them as late would be a lie that never ends.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Counted <b>across all dates</b> from the converged truth, so the board does not change when a day tab does.',
          '<b>Archived \u2260 late.</b> It is history.',
          '<b>Needs processing</b> = no AliExpress order placed yet \u2014 the same test Order processing uses.' ] }
      ] },

    { key: 'orders', label: 'Today\u2019s orders', checked: '21 Dec 2026',
      detail: [
        { h: 'What a processor must not do', items: [
          'Do not rename a column to make it tidier \u2014 the whole chain matches on those exact words, trailing spaces included.',
          'Do not put two costs in one cell. It has broken the books before.',
          'Do not record tracking against the replacement; it goes on the <b>original</b> eBay order.',
          'Do not leave the cost blank \u201cfor now\u201d: a row without both fields is invisible to every count in the portal.'] },
        { h: 'The two things that must be written', rows: [
          ['AliExpress cost', 'What was paid for it.'],
          ['AliExpress order number', 'Both together are what counts as processed.'],
          ['Then, when it ships', 'The tracking \u2014 which is what the delivery pages follow.'] ] },
        { h: 'Why the labels look odd \u2014 and must stay that way', items: [
          'The live tabs carry <b>\u201cOrder number\u201d</b> (column B, eBay) and <b>\u201cOrder Number\u201d</b> (column M, AliExpress) \u2014 same letters, different case. They are told apart by a hint, never by renaming a column the team reads every day.',
          '\u201cAli Express Link\u201d is two words on the sheet; \u201cCost \u201d and \u201cImage Link \u201d carry trailing spaces on wide tabs and none on narrow ones.',
          'The post-to block floats across <b>14 column positions</b> and is missing from <b>7 tabs entirely</b> \u2014 so no address field is ever assumed present; each renders only if the payload carries it.',
          'REPLACEMENT rows have no new-link column, so that field is drawn from what the server says is writable.',
          'Order earning and every buyer address field are decided <b>server-side</b>; this screen renders what arrives and derives nothing, and no field is ever merely hidden by styling.'] }
      ],
      what: 'The processor\u2019s own workspace for the day: the orders in front of them, and the two things they must write on each.',
      who: 'Order Processors, Team Lead, Management', source: 'The live order book of each account',
      flow: [
        { k: 'person', t: 'You work down today\u2019s orders', d: 'Each row is the order as the workbook has it.' },
        { k: 'person', t: 'You record the purchase', d: 'The AliExpress cost and the AliExpress order number \u2014 the same two things Order processing counts.' },
        { k: 'person', t: 'When it ships you record the tracking', d: 'Which is what the delivery pages then follow.' },
        { k: 'stop', t: 'The sheet\u2019s own words are kept, typos and all', d: 'Two columns both called \u201corder number\u201d in different cases, \u201cAli Express Link\u201d as two words, trailing spaces \u2014 they are told apart by a hint, never by renaming a column the team reads every day.' },
        { k: 'stop', t: 'Earnings and buyer addresses are decided by the server', d: 'This screen renders what it is handed and works nothing out, so there is no rule here to get wrong \u2014 and no field is merely hidden by styling.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'A field that is not in the payload is <b>not drawn</b>, rather than drawn empty \u2014 the address block sits in 14 different places and is missing from 7 tabs entirely.',
          'Replacement rows have no new-link column, so that field comes from what the server says is writable.' ] }
      ] },

    { key: 'replacements', label: 'Replacement orders', checked: '21 Dec 2026',
      detail: [
        { h: 'Before approving one', items: [
          'Is the first parcel genuinely lost, or merely slow? Day 11 with no movement is the working line.',
          'A replacement costs the item again and earns nothing \u2014 weigh it against a refund, which costs the earning only.',
          'If the supplier is the cause, fix the supplier on <b>Supplier sourcing</b> or the same thing happens next week.',
          'The tracking goes on the <b>original</b> order, or eBay still counts it as not received.'] },
        { h: 'The lifecycle, since 1 October', rows: [
          ['Who may raise one', 'CS, Team Lead, Management and Order Processors \u2014 with a preset reason; a custom reason demands an explanation.'],
          ['Who approves', '<b>Management, first.</b> Nothing is bought on one person\u2019s say-so.'],
          ['On approval', 'The item lands on today\u2019s tab of that account\u2019s live order book, headed REPLACEMENT ORDER.'],
          ['Then', 'A task goes to the handling Order Processor, who records the AliExpress cost and order id.'],
          ['The tracking', 'Added on eBay <b>against the original order</b> \u2014 and recording it completes the task.'],
          ['The archive', 'Everything stays. A replacement is part of that order\u2019s story for good.'] ] }
      ],
      what: 'When a buyer is getting the item again: who may ask, who approves, and who buys it.',
      who: 'CS, Team Lead, Management and Order Processors raise \u00b7 Management approves', source: 'The replacements desk',
      flow: [
        { k: 'person', t: 'Somebody raises a replacement', d: 'Against any order, with a preset reason. A custom reason demands an explanation.' },
        { k: 'person', t: 'Management approves it first', d: 'Since October nothing goes straight through.' },
        { k: 'auto', t: 'On approval it lands on today\u2019s tab', d: 'In that account\u2019s live order book, headed REPLACEMENT ORDER, and a task goes to the handling Order Processor.' },
        { k: 'person', t: 'The processor buys it and records it', d: 'The AliExpress cost, the AliExpress order id, and \u2014 once it ships \u2014 the tracking, added on eBay against the original order.' },
        { k: 'auto', t: 'The tracking completes the task', d: 'And everything stays on the archive.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>Management approves before anything is bought.</b>',
          'The replacement is written against the <b>original order</b> on eBay, not as a new order of its own.',
          'Nothing leaves the archive \u2014 a replacement is part of that order\u2019s story for good.' ] }
      ] },

    { key: 'sourcing', label: 'Sourcing links', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging the Missing tab', items: [
          'It is sorted by <b>30-day sales</b>: the top row is the listing losing the most money by having no supplier.',
          'A link typed here cannot be overwritten by a sheet push \u2014 so typing it is the permanent fix, not a patch.',
          'Three slots exist so a dead supplier is not an outage. One working link is survival; three is safety.',
          '16 December audit: <b>223 listings sell 2+ a week, and 15 of them had a dead supplier.</b>'] },
        { h: 'The rules', rows: [
          ['Three slots', 'Supplier 1, 2 and 3 per active listing.'],
          ['Where links come from', 'The Main Sheet\u2019s supplier columns, through the Engine.'],
          ['A link typed here', 'Lives in the portal\u2019s own store and <b>wins the merge</b> \u2014 a sheet push can never erase it.'],
          ['The Missing tab', 'Listings with not one working link, <b>sorted by 30-day sales</b> \u2014 the biggest seller gets a supplier first.'],
          ['The 09:00 letter', 'Points the Order Processors at it every day it is not empty. The Missing tab IS their queue.'] ] }
      ],
      what: 'Three supplier slots for every active listing, and the queue of listings that have none.',
      who: 'Order Processors, Team Lead, Management', source: 'The sheets\u2019 supplier columns plus the portal\u2019s own overrides',
      flow: [
        { k: 'auto', t: 'Links from the Main Sheet arrive through the Engine', d: 'Supplier 1, 2 and 3.' },
        { k: 'person', t: 'A link typed here is kept in the portal\u2019s own store', d: 'And it wins the merge \u2014 so a sheet push can never erase what somebody typed.' },
        { k: 'check', t: 'Has a listing no working link at all?', d: 'Then it is somebody\u2019s job today.',
          outs: [ { a: 'None working', b: 'it goes on the Missing tab, sorted by 30-day sales' }, { a: 'At least one', b: 'listed normally' } ] },
        { k: 'auto', t: 'The 09:00 letter points at it', d: 'Every day the Missing tab is not empty, the Order Processors are letter-ed. The Missing tab IS their queue.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>Three slots per active listing.</b>',
          'A link typed in the portal <b>beats</b> the sheet and cannot be overwritten by a push.',
          'Missing is sorted by <b>30-day sales</b> \u2014 the listing that sells most gets a supplier first.' ] }
      ] },

    { key: 'listDesk', label: 'Listing desk', checked: '21 Dec 2026',
      detail: [
        { h: 'Finding and freeing stuck work', items: [
          'Press the lister, not the task list \u2014 the desk is built people-first because that is how work gets stuck.',
          '<b>Take back</b> returns the product to Send to listers; use it when somebody is away or overloaded.',
          'Delete task removes the job, not the product \u2014 the product goes back to the approved pile.',
          'The comment trail and the hunt it came from are on the card, so you do not have to ask the hunter.'] },
        { h: 'What each press opens', rows: [
          ['A lister\u2019s name', 'Every task sitting with them, with its status.'],
          ['A task', 'The listing itself \u2014 the job card, the comment trail, and the hunt it came from.'],
          ['Take back', 'Returns the item to <b>Send to listers</b> so somebody else can have it. This is how a stuck listing is freed.'],
          ['Delete task', 'Removes the job, not the product.'],
          ['A lister\u2019s own view', 'Their work, and reject-back with a reason \u2014 unchanged.'] ] }
      ],
      what: 'Every lister\u2019s name across the top; press one and everything sitting with them opens.',
      who: 'Listing leads, Team Lead, Management \u00b7 a lister sees their own', source: 'The listing task store',
      flow: [
        { k: 'person', t: 'You press a lister\u2019s name', d: 'And every task sitting with them opens, with its status.' },
        { k: 'person', t: 'You press a task and the listing itself opens', d: 'The job card, the comment trail, and the hunt it came from \u2014 all in one place.' },
        { k: 'person', t: 'Take back, or delete', d: '<b>Take back</b> returns the item to Send to listers so somebody else can have it. That is how a listing stuck in one person\u2019s tasks is found, read and freed.' },
        { k: 'person', t: 'A lister rejects back with a reason', d: 'Their own work, their own reason \u2014 unchanged by any of the above.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'The desk is <b>lister-first</b>: people across the top, work underneath.',
          '<b>Take back</b> is the cure for a stuck listing \u2014 it goes back to the approved pile rather than being deleted.' ] }
      ] },

    { key: 'listingCorrections', label: 'Listing corrections', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging a correction backlog', items: [
          'Grouped by lister \u2014 one person with many open corrections is a training problem, not a volume problem.',
          'A correction cannot lapse: it stays open until the draft comes back, the listing goes live, or Management marks it fixed.',
          'If the same correction is raised twice on one listing, the note was not specific enough the first time.'] },
        { h: 'When a correction closes', rows: [
          ['The lister hands it back', 'Leave in draft, or resend here.'],
          ['The listing goes live', 'Or is submitted.'],
          ['Management marks it fixed', 'Explicitly.'],
          ['Until then', 'It stays open \u2014 a correction cannot quietly lapse.'] ] },
        { h: 'Why the page exists', items: [
          'Listings were being sent back and the listers <b>had no way to send them forward again</b>.',
          'One feed judges which new-listing tasks still need correcting: the sheet\u2019s own \u201creturned:\u201d notes from the Go-live desk, plus notes management raises from any task card.',
          'Nothing here writes the tasks sheet.'] }
      ],
      what: 'Listings sent back to a lister to be put right, and whether they have come back.',
      who: 'Management and listing leads see everyone\u2019s \u00b7 a lister sees their own', source: 'One feed that judges which listing tasks still need correcting',
      flow: [
        { k: 'person', t: 'A listing is sent back', d: 'Either from the Go-live desk, or as a note management raises from any task card or from this page.' },
        { k: 'auto', t: 'The correction stays open', d: 'Until the lister hands the corrected draft back, the listing is submitted or live, or management marks it fixed. It cannot quietly lapse.' },
        { k: 'person', t: 'The lister resends from the row', d: 'Leave it in draft, or send it back here.' },
        { k: 'person', t: 'Management can send it back again, or mark it fixed', d: 'Grouped by lister, so a person\u2019s backlog is one block rather than scattered.' }
      ],
      bullets: [
        { h: 'Why the page exists', items: [
          'Listings were being sent back and the listers <b>had no way to send them forward again</b>. This is that way.',
          'Nothing here writes the task sheet \u2014 it reads one feed and judges from it.' ] }
      ] },

    { key: 'revisionDesk', label: 'Revision desk', checked: '21 Dec 2026',
      detail: [
        { h: 'What a revision is for', items: [
          'A listing live <b>7+ days with no sales</b> is not a bad product yet \u2014 it is usually title, photo, price or dispatch time.',
          'The advertising rules push the same listing at <b>72 hours</b> and <b>7 days</b>, so the queues overlap by design.',
          'Revising without changing anything buyers see wastes the attempt; the ladder only gives a listing so many.'] },
        { h: 'What queues a revision', rows: [
          ['The nightly qualifier', 'Live <b>7 or more days with no sales</b> becomes a revision task on its own.'],
          ['By hand', 'The raise form on the same page, assigned to a person.'],
          ['The advertising rules', 'Rule 4 hands a listing over after <b>72 hours</b>; rule 5 after <b>7 days</b>, with an SQR campaign built.'],
          ['The 72-hour archive', 'Lives on the 7-day revision page, not here.'] ] }
      ],
      what: 'One home for listing revisions: the ones the system queued by itself, and the ones a person raises.',
      who: 'Listing leads, Team Lead, Management', source: 'The nightly qualifier and the raise form',
      flow: [
        { k: 'auto', t: 'Every night the qualifier looks for listings that are not selling', d: 'Live seven days or more with no sales becomes a revision task on its own \u2014 nobody has to notice.' },
        { k: 'person', t: 'Or you raise one by hand', d: 'From the form on the same page, assigned to a person.' },
        { k: 'person', t: 'The revision is done and the listing goes back out', d: 'Its 72-hour archive lives on the 7-day revision page.' },
        { k: 'auto', t: 'The advertising rules push the same way', d: 'Rule 4 hands a listing to the revision agent after 72 hours; rule 5 after 7 days with a search-query campaign built.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'The auto-queue rule: <b>live 7+ days with no sales</b>.',
          'The counts and the raise form sit on the same page, so queueing and doing are not two screens.' ] }
      ] },

    { key: 'listingDecisions', label: 'Listing decisions', checked: '21 Dec 2026',
      detail: [
        { h: 'The 20-day call', items: [
          'By 20 days the listing has had its \u00a35, two revisions and an advertising life. The question is end it or keep it unadvertised.',
          'Check the supplier is alive before ending \u2014 a dead supplier makes any listing look like a failure.',
          'The 7-day and 14-day boards were retired on 20 December because the advertising rules now do that work; do not look for them.'] },
        { h: 'What is live and what was retired', rows: [
          ['Live', 'The <b>20-day final desk</b> \u2014 the listing ladder\u2019s last rung.'],
          ['Retired 20 Dec 2026', 'The 7-day zero-sale board and the 14-day review \u2014 the advertising rules took over that job.'],
          ['Why retired, not parked', 'A rule that has been replaced is deleted, never left running quietly beside its replacement.'] ] }
      ],
      what: 'The final desk for a listing that has had its chances \u2014 the ladder\u2019s last rung.',
      who: 'Management, Ops Head, listing leads', source: 'The listing ladder',
      flow: [
        { k: 'auto', t: 'A listing climbs the ladder', d: 'Go-live, first revision, second revision, and so on.' },
        { k: 'person', t: 'At twenty days it reaches the final desk', d: 'Where a person decides what becomes of it.' },
        { k: 'stop', t: 'The 7-day zero-sale board and the 14-day review were retired on 20 December 2026', d: 'The advertising rules took over that job, so those two boards were removed rather than left running in parallel. What remains is the 20-day desk, unchanged.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Only the <b>20-day final desk</b> is live.',
          'A rule that has been replaced is <b>deleted</b>, not left running quietly beside its replacement.' ] }
      ] },

    { key: 'listing', label: 'Assigned listings', checked: '21 Dec 2026',
      detail: [
        { h: 'What a lister is judged on', items: [
          'Entering the Item ID is the step that matters \u2014 everything downstream waits on it.',
          'Twelve products are topped up at UK midnight; a desk that is empty before midnight means the approved pile ran dry, not that the lister is fast.',
          'No profit figure is ever sent to this screen, so a lister cannot and should not be asked to judge margin.'] },
        { h: 'The gates a listing passes', rows: [
          ['Where products come from', 'The approved pile \u2014 topped up to <b>twelve</b> at UK midnight.'],
          ['The two-stage clock', 'What keeps a job moving rather than sitting.'],
          ['The Item ID gate', 'Entering the number is what starts the campaign, the supplier task and the 7-day review.'],
          ['The column names', 'The live sheet\u2019s own, typos included \u2014 this screen only reads them, and correcting them here would break the match.'],
          ['Money', '<b>Never on a lister\u2019s screen.</b> No profit, no ROI, no analysis \u2014 the server does not even send those fields.'] ] }
      ],
      what: 'A lister\u2019s own workspace: the products handed to them, and the gate they pass each one through.',
      who: 'Listers', source: 'Their own listing work',
      flow: [
        { k: 'auto', t: 'Products arrive from the approved pile', d: 'Topped up to twelve at UK midnight.' },
        { k: 'person', t: 'The lister builds the listing', d: 'With the sheet\u2019s own column names in front of them \u2014 typos and all, because this screen only reads those names and correcting them here would break the match.' },
        { k: 'person', t: 'The Item ID gate', d: 'Once published, the item number is entered \u2014 and that is what starts everything downstream.' },
        { k: 'stop', t: 'Nothing on a lister\u2019s screen is profit', d: 'No profit, no return on investment, no analysis \u2014 the server does not even send those fields, and nothing here works one out from the source price.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'The <b>two-stage clock</b> and the <b>Item ID gate</b> are what move a listing forward.',
          'A lister is never shown money. The page cannot leak it, because it is never sent.' ] }
      ] },

    { key: 'listingArchive', label: 'Listings archive', checked: '21 Dec 2026',
      detail: [
        { h: 'What it is good for', items: [
          'Reading how a strong listing was actually written, before writing your own.',
          'Settling who did what, with a date, without asking anybody.',
          'If the Engine is down it falls back to your own work \u2014 a short archive does not mean work disappeared.'] },
        { h: 'The rules', rows: [
          ['Whose work', 'Every lister\u2019s, newest first \u2014 the archive is collective, by the owner\u2019s decision.'],
          ['Why collective', 'So a lister can see how the work is done, not only their own.'],
          ['The Mine chip', 'Narrows it to your rows in one press.'],
          ['If the Engine is unreachable', 'It falls back to your own work rather than showing nothing.'] ] }
      ],
      what: 'Every completed listing job and revision by every lister, newest first.',
      who: 'Every lister, and the leads', source: 'The task mirror',
      flow: [
        { k: 'auto', t: 'A finished job joins the archive', d: 'With who did it and when.' },
        { k: 'person', t: 'Every lister sees the whole team\u2019s archive', d: 'On the owner\u2019s instruction \u2014 so a lister can see how the work is done, not only their own.' },
        { k: 'person', t: 'A \u201cMine\u201d chip narrows it to your rows', d: 'The team view is the default; your own is one press away.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'The archive is <b>collective</b>, by the owner\u2019s decision.',
          'If the Engine cannot be reached it falls back to your own work rather than showing nothing.' ] }
      ] },

    { key: 'pipeline', label: 'Pipeline', checked: '21 Dec 2026',
      detail: [
        { h: 'Reading the board as a manager', items: [
          'A pile at <b>Approved</b> \u2192 listers are the bottleneck.',
          'A pile at <b>Listing</b> \u2192 work is assigned but not moving; open the Listing desk by person.',
          'A pile at <b>CPC research</b> \u2192 the keyword approver is the queue.',
          'A pile at <b>Revision</b> \u2192 listings are going live and not selling; that is a hunting or pricing problem, not a listing one.'] },
        { h: 'The six stages', rows: [
          ['Hunted', 'Submitted by a hunter.'], ['Approved', 'Cleared the gate, waiting for a lister.'],
          ['Listing', 'With a lister now.'], ['CPC research', 'Keywords being worked out.'],
          ['Live + campaign', 'Selling and advertised.'], ['Revision', 'Being fixed.'] ] },
        { h: 'Worth knowing', items: [
          'A card is a <b>door</b> \u2014 it opens the screen that actually owns that work.',
          'Nothing on this board writes. It is a view of six other places and never becomes a seventh.',
          'A full stage tells you where the next bottleneck is before anybody complains about it.'] }
      ],
      what: 'The whole product journey as one board: hunted \u2192 approved \u2192 listing \u2192 keyword research \u2192 live with a campaign \u2192 revision.',
      who: 'Management, Ops Head, Team Lead', source: 'Read-only, from the screens that own each stage',
      flow: [
        { k: 'auto', t: 'Each stage counts what is sitting in it', d: 'So you can see where the work is piling up, not only how much there is.' },
        { k: 'person', t: 'A card is a door', d: 'Press it and the screen that actually owns that work opens.' },
        { k: 'stop', t: 'Nothing on this board writes', d: 'It is a view of six other places, and it never becomes a seventh place where work is done.' }
      ],
      bullets: [
        { h: 'The stages', items: [
          '<b>Hunted \u00b7 Approved \u00b7 Listing \u00b7 CPC research \u00b7 Live + campaign \u00b7 Revision.</b>',
          'A stage that is full tells you where the next bottleneck is before anybody complains about it.' ] }
      ] },

    { key: 'calculator', label: 'Order earning calculator', checked: '21 Dec 2026',
      detail: [
        { h: 'Using it to make a call', items: [
          'Enter the real selling price and the real category \u2014 the fee is banded, so the category changes the answer.',
          'The <b>\u00a34 profit principle</b> is judged on what this calculator returns, not on the margin before fees.',
          'CPC carries its own VAT (\u00d7 1.2) and is not inside eBay\u2019s fees; general-campaign advertising is.',
          'If the answer disagrees with the team\u2019s own sheet, something was entered differently \u2014 the maths here is that file, symbol for symbol.'] },
        { h: 'What it charges, symbol for symbol', rows: [
          ['Final value fee', 'Banded by category and charged <b>marginally</b>, band by band \u2014 not one flat rate.'],
          ['Per-order fee', '10p / 30p / 40p \u2014 the 40p applies above \u00a310.'],
          ['Regulatory charge', '0.35%.'],
          ['Advertising', 'The Promoted-General rate as a percentage of the sale.'],
          ['VAT', '20% on all fees; CPC \u00d7 1.2 for its own VAT.'],
          ['VAT to HMRC', 'The sheet\u2019s own convention.'] ] },
        { h: 'Why it is a port, not a re-think', items: [
          'The earlier version asked the backend for a flat per-account fee and knew nothing of the category bands, the per-order fee above \u00a310, sale discounts, the ad rate or the VAT section \u2014 <b>every number it printed disagreed with the tool the team actually uses</b>.'] }
      ],
      what: 'The owner\u2019s own earning calculator, ported into the portal symbol for symbol.',
      who: 'Everyone who may see money', source: 'The owner\u2019s own calculator file',
      flow: [
        { k: 'person', t: 'You enter the sale and the category', d: 'And the calculator does exactly what the team\u2019s own tool does.' },
        { k: 'auto', t: 'The fees are worked out in bands', d: 'Final value fee by category, charged marginally band by band \u2014 not one flat rate.' },
        { k: 'auto', t: 'Then the rest of the real charges', d: 'The per-order fee, the regulatory charge, the advertising rate as a share of the sale, VAT on all fees, and cost-per-click with its own VAT.' },
        { k: 'stop', t: 'It is a port, not a re-think', d: 'The earlier version asked for a flat fee per account and knew nothing of the bands, the per-order fee above \u00a310, sale discounts or the VAT section \u2014 so every number it printed disagreed with the tool the team actually uses.' }
      ],
      bullets: [
        { h: 'What it charges', items: [
          '<b>Banded final value fee</b> by category \u00b7 per-order fee <b>10p / 30p / 40p</b> \u00b7 <b>0.35%</b> regulatory charge.',
          'Advertising as a percentage of the sale \u00b7 <b>20% VAT on all fees</b> \u00b7 CPC \u00d7 1.2.',
          'And the VAT-to-HMRC section in the sheet\u2019s own convention.' ] }
      ] },

    { key: 'huntDesk', label: 'Hunting dashboard & intelligence', checked: '22 Dec 2026',
      detail: [
        { h: 'What the intelligence is for', items: [
          'Sold counts are a <b>nightly delta</b> from eBay\u2019s own figures \u2014 slower than the paid tool, and honest.',
          'A rising product with few sellers is the case to act on; a rising product with many is already a price war.',
          'The outcomes tab is the only honest scorecard: what we approved, and what it actually did.'] },
        { h: 'What is on it', rows: [
          ['Opportunities', '<b>Complete rows only</b>: a UK-located listing, eBay\u2019s sold count read, an AliExpress supplier read with its price, and nothing we have ever listed or hunted. Rows still waiting for their supplier are counted, never shown.'],
          ['New & selling', 'UK listings first listed in the last 60 days that already sell: <b>50+ sold</b>, and the promising <b>10\u201349 sold</b>.'],
          ['Deep research', 'A hunter types 8\u201310 keywords; each is searched on eBay UK, the best 40 listings\u2019 sold counts read, its Terapeak graphs queued and its listings\u2019 suppliers searched first. At least 10 products a keyword where eBay has them, no upper limit.'],
          ['Seasons', 'The UK buying year, month by month: habits, segments, keywords, Terapeak figures and graphs (30 d, 60 d, 90 d, 12 months, 2 years) and the UK listings that sell. The month to hunt is two ahead.'],
          ['My desk (last box)', 'The signed-in person\u2019s own hunts, revisions, link requests and rejection reasons. The page opens on <b>Opportunities</b>, with the list first and the summary tiles under it.'],
          ['Sold counts', 'Measured as a <b>nightly change</b> in eBay\u2019s own sold figures \u2014 which is what replaced the paid research tool.'],
          ['Missing supplier link', 'Arrives as an ordinary task, not as a special case here.'],
          ['Management', 'Reads the fleet view \u2014 every hunter at once.'],
          ['Merged 19 Dec 2026', 'Hunting intelligence became tabs on this page; the old address redirects here.'] ] }
      ],
      what: 'The hunters\u2019 own board, and the intelligence behind what is worth hunting \u2014 one page since 19 December.',
      who: 'Hunters see their own \u00b7 Management and Team Lead see the fleet', source: 'The hunt store and the Engine\u2019s market scans',
      flow: [
        { k: 'auto', t: 'The page opens on Opportunities', d: 'The list first, the summary tiles under it. My desk (your own hunts and revisions) is the last box.' },
        { k: 'auto', t: 'Every hour at minute 13 the scanner searches 20 keywords on eBay UK', d: 'UK-located listings only. New hunter keywords first, then this month\u2019s and the next two months\u2019 season keywords (kept fresh every 3 days), then never-scanned ones, then keywords that scored 50+ (daily), the rest weekly. The \u201cnewly listed\u201d search runs once a week per keyword.' },
        { k: 'auto', t: 'Sold counts are read and re-read', d: 'First read for the top 30 and every new listing; re-read only while a listing matters (shortlisted, top 15, score 45+, or new and selling 10+).' },
        { k: 'auto', t: 'Our own products are removed', d: 'Every candidate is checked against every title we have ever listed on any account (live or ended) and every approved or pending hunt \u2014 3,000 an hour, round and round.' },
        { k: 'auto', t: 'AliExpress suppliers are searched in Hasib\u2019s Chrome', d: 'The idle AliExpress reader searches one candidate every 10 minutes (faster searching trips AliExpress\u2019s slider check at once), the hourly reader up to 2 more. Order: shortlisted, Deep-research keywords, new listings selling 10+, best scores. A slider or robot check is never touched: the lane pauses until Hasib slides it in his Chrome.' },
        { k: 'auto', t: 'Terapeak is read in the background', d: 'Up to 40 a day, 3 waiting at once, a hunter\u2019s paste always first: Deep-research keywords, this month\u2019s and the next two months\u2019 season keywords, the best keywords.' },
        { k: 'person', t: 'A hunter researches, shortlists or presses Hunt this', d: 'Hunt this opens Product hunting 2 pre-filled.' },
        { k: 'person', t: 'Management reads the fleet view', d: 'Every hunter at once.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>UK only</b>: listings located outside the UK are never scanned, shown or kept (owner, 22 December).',
          '<b>Never a product we already list</b>: a title 60%+ alike to anything we have listed or hunted is hidden everywhere on this page.',
          '<b>No half-baked rows</b> on Opportunities: sold count read and a supplier read with its price, or the row waits off the board. Near-identical listings fold into one (\u201c+N alike\u201d).',
          'Keyword chips are built from the rows at the chosen score, each with its count \u2014 a chip never opens an empty table.',
          'Eligible for a supplier search: UK, sold count read, not ours, and score 45+, or a Deep-research keyword with 3+ sold, or new (under 60 days) with 10+ sold.',
          'Hunting has its own eBay budget: 3,200 Browse calls a UK day.',
          'Hunting intelligence was <b>merged into this page as tabs</b> on 19 December; the old address redirects here.',
          'What sold is measured as a <b>nightly change</b> in eBay\u2019s own sold counts, which is what replaced the paid research tool.' ] }
      ] },

    { key: 'hunting', label: 'Product hunting', checked: '21 Dec 2026',
      detail: [
        { h: 'The 33 columns exist because', items: [
          'Every refusal reason the reviewers use maps to one of them \u2014 a blank column is usually the reason a hunt comes back.',
          'The projected profit the hunter sees is the same figure the reviewer sees, so there is nothing to argue about.',
          'Supplier links are part of the hunt, not an afterthought \u2014 a hunt with no live supplier cannot be approved.'] },
        { h: 'The hunt, and its gate', rows: [
          ['The form', '33 columns \u2014 the product, the supplier links, the competitor reading, the numbers.'],
          ['The calculator', 'The hunter\u2019s own projected profit, so the number in front of them is the number the reviewer sees.'],
          ['The gate', 'The <b>\u00a34 profit principle</b>.'],
          ['The backup', 'Every hunt is written to the backup workbook the same moment it is submitted.'],
          ['A refusal', 'Always names its reason.'] ] }
      ],
      what: 'The 33-column hunt form: everything a hunter must establish before a product can be proposed.',
      who: 'Hunters', source: 'The hunt form and the hunter\u2019s own calculator',
      flow: [
        { k: 'person', t: 'You fill the 33 columns', d: 'The product, the supplier links, the competitor reading, the numbers.' },
        { k: 'auto', t: 'The calculator works out the projected profit', d: 'The hunter\u2019s own, so the number in front of them is the number the reviewer will see.' },
        { k: 'person', t: 'You submit it', d: 'And it joins Hunt approvals.' },
        { k: 'check', t: 'Does it clear the gate?', d: 'The \u00a34 profit principle.',
          outs: [ { a: 'Clears', b: 'it can be approved' }, { a: 'Breaks it', b: 'refused, with the reason' } ] }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Every hunt is written to the <b>backup workbook the same moment</b> it is submitted.',
          'The gate is the <b>\u00a34 profit principle</b>, and the refusal always names the reason.' ] }
      ] },

    { key: 'hunting2', label: 'Product hunting 2', checked: '21 Dec 2026',
      detail: [
        { h: 'Why it runs beside the old form', items: [
          'Auto-filled figures must be checked against the source chip before they are trusted.',
          'Until every parameter is confirmed, the old form remains the one of record \u2014 the owner\u2019s instruction.',
          'Both forms write to the same store, so a hunt submitted here is reviewed in the same queue.'] },
        { h: 'What is different from the old form', rows: [
          ['Auto-fill', 'Market history over 30 days, 90 days and 2 years, with graphs drawn by the Engine.'],
          ['Source chips', 'A blue chip under every filled box saying where its figure came from.'],
          ['Clear', 'Empties the auto-filled boxes in one press.'],
          ['The same', '33 columns, the same approvals, the same store \u2014 nothing is registered twice.'],
          ['The old page', 'Stays untouched until every parameter here is confirmed; only then does the previous version go.'] ] }
      ],
      what: 'The next version of the hunt form, running beside the old one until every figure on it is confirmed.',
      who: 'Hunters', source: 'The same hunt store, with automatic filling',
      flow: [
        { k: 'auto', t: 'The boxes fill themselves where they can', d: 'Market history over 30 days, 90 days and 2 years, with the graphs drawn from the Engine.' },
        { k: 'auto', t: 'Every filled box says where its figure came from', d: 'A small source chip under it \u2014 so a hunter knows what was found and what they must still establish.' },
        { k: 'stop', t: 'The old page stays untouched until this one is confirmed', d: 'The owner\u2019s instruction: build it separately, run it, and only then retire the previous version. Two forms, one store \u2014 nothing is registered twice.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Same <b>33 columns</b>, same approvals, same store.',
          'A filled box is <b>labelled with its source</b>; a blank one is still the hunter\u2019s job.' ] }
      ] },

    { key: 'approvedArchive', label: 'Send to listers', checked: '21 Dec 2026',
      detail: [
        { h: 'Choosing an account and a lister', items: [
          'The account decides whose books, whose fees and whose standards carry it \u2014 it is not a cosmetic choice.',
          'The campaign type decides what the advertising rules will do with it from day 1.',
          'A lister already at twelve will not start it tonight; the midnight top-up fills whoever is short.',
          'Items sitting long in <b>Pending send</b> are approved money doing nothing.'] },
        { h: 'The two sections', rows: [
          ['Pending send', 'Approved items with no listing task yet \u2014 each a card with one form: account \u00b7 campaign type \u00b7 lister.'],
          ['Sent', 'Items already handed over, with who holds them and the status.'],
          ['Approval itself', 'No longer picks a lister. Approving says the product is good, and nothing else.'],
          ['The owner\u2019s picks', 'Stay on the card, so a product keeps its chosen account and lister until it is sent.'],
          ['UK midnight', 'Every lister is topped up to <b>twelve</b> from this same pile.'],
          ['Profit on the card', 'Rides only for the roles the server lets see it.'] ] }
      ],
      what: 'The second step after approval: choosing who lists an approved product, on which account, with which campaign.',
      who: 'Management, Ops Head, Team Lead', source: 'The approved pile',
      flow: [
        { k: 'auto', t: 'Approval no longer picks a lister', d: 'Approving says the product is good. Nothing else.' },
        { k: 'person', t: 'Here you choose the account, the campaign type and the lister', d: 'Each approved product is a card with that one form on it.' },
        { k: 'auto', t: 'Send creates the listing task', d: 'And the product moves from Pending send to Sent, showing who holds it and how it is going.' },
        { k: 'auto', t: 'At UK midnight every lister is topped up to twelve', d: 'From this same approved pile, so nobody runs dry overnight.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Two sections only: <b>Pending send</b> and <b>Sent</b>.',
          'The owner\u2019s picks stay on the card, so a product keeps its chosen account and lister until it is sent.',
          'Profit figures ride on the card only for the roles the server lets see them.' ] }
      ] },

    { key: 'huntRevisions', label: 'Revisions (hunting)', checked: '21 Dec 2026',
      detail: [
        { h: 'Reading it as a manager', items: [
          'A hunter with several stuck is usually missing one specific skill \u2014 read the reasons together, not one by one.',
          'A revision with no movement for days is the same as a refusal, but nobody has said so.'] },
        { h: 'How it works', rows: [
          ['What lands here', 'Hunts a reviewer marked <b>Revision required</b>, each with the reason to fix.'],
          ['One press', 'Revise opens it straight in the hunting form, reason in hand.'],
          ['A hunter sees', 'Their own. Management, Ops Head and Team Lead see everyone\u2019s.'],
          ['Saving', 'Done by the hunt form \u2014 this page hands off, so there is one place where a hunt is written.'] ] },
        { h: 'Why it exists', items: [
          'Before this page, REVISION REQUIRED hunts had <b>no home</b> \u2014 only a button buried in My hunts, so one hunter had seven stuck where nobody could see them.',
          'Each row shows the reason to fix and a one-press Revise that opens it straight in the hunting form.',
          'A hunter sees their own; Management, Ops Head and Team Lead see everyone\u2019s as an oversight worklist.',
          'The page hands off and does not save \u2014 the revision itself is written by the hunt form, so there is one place where a hunt is saved.'] }
      ],
      what: 'Hunts sent back for revision, each showing what must be fixed, with one press to reopen it.',
      who: 'A hunter sees their own \u00b7 Management, Ops Head and Team Lead see everyone\u2019s', source: 'The hunt store',
      flow: [
        { k: 'person', t: 'A reviewer marks a hunt Revision required', d: 'With the reason.' },
        { k: 'auto', t: 'It lands on this list', d: 'Before this page existed those hunts had no home \u2014 one hunter had seven stuck behind a button nobody looked at.' },
        { k: 'person', t: 'One press reopens it in the hunt form', d: 'With the reason in front of them.' },
        { k: 'stop', t: 'The page hands off; it does not save', d: 'The revision itself is saved by the hunt form, so there is one place where a hunt is written.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'A revision is <b>never a quiet rejection</b> \u2014 it carries the reason and a way back in.',
          'Management reads it as an oversight list: who is stuck, and on what.' ] }
      ] },

    { key: 'huntRecords', label: 'Hunt records', checked: '21 Dec 2026',
      detail: [
        { h: 'Using it well', items: [
          'Read the <b>not approved</b> tab before hunting \u2014 the reasons are the training.',
          'Check whether a product was refused before; re-submitting a refused product is the commonest waste in hunting.'] },
        { h: 'The three tabs', rows: [
          ['Approved', 'What cleared the gate.'],
          ['Not approved', 'With every rejection reason \u2014 which is the training.'],
          ['Pending approval', 'Still in the pipeline.'],
          ['Order', 'Newest first, over the whole hunting database. Nothing is removed.'],
          ['Read-only', 'Reviewers still decide on Hunt approvals; this page decides nothing.'],
          ['Profit and personal fields', 'Stripped per role by the server.'] ] }
      ],
      what: 'The whole hunting history in three tabs by outcome: approved, not approved, still pending.',
      who: 'Every hunter, and the leads', source: 'The hunting database',
      flow: [
        { k: 'auto', t: 'Everything ever hunted is here, newest first', d: 'Nothing is removed.' },
        { k: 'person', t: 'A hunter reads the rejections before hunting again', d: 'That is the point of the page: the reasons are the training.' },
        { k: 'stop', t: 'Read-only', d: 'Decisions are still made on Hunt approvals. This page decides nothing.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Three tabs: <b>Approved \u00b7 Not approved \u00b7 Pending approval</b>.',
          'Profit and personal fields are stripped per role by the server, not hidden by the page.' ] }
      ] },

    { key: 'ideaBox', label: 'Idea box', checked: '21 Dec 2026',
      detail: [
        { h: 'Why it is kept permanently', items: [
          'An idea refused today can be right in three months \u2014 the record is what makes that possible.',
          'The author is credited, which is the whole reason people keep sending them.'] },
        { h: 'How an idea travels', rows: [
          ['Who may send one', '<b>Every approved person</b> \u2014 not only hunters.'],
          ['The record', 'Permanent, and the author is credited.'],
          ['The states', 'NEW \u2192 PICKED UP \u2192 HUNTED, or NOT NOW.'],
          ['If it gets built', 'The person who sent it is given a shoutout.'] ] }
      ],
      what: 'Anybody in the company can put a product idea forward, and it is kept.',
      who: 'Everyone may send \u00b7 hunters and Management move it along', source: 'The idea store',
      flow: [
        { k: 'person', t: 'Anyone sends an idea', d: 'Every approved person has the box.' },
        { k: 'auto', t: 'The author is credited and the record is permanent', d: 'An idea is never anonymous and never deleted.' },
        { k: 'person', t: 'It moves through its states', d: 'New \u2192 picked up \u2192 hunted, or not now.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>Everyone</b> can send one \u2014 not only hunters.',
          'The record is <b>permanent</b> and the author is credited; ideas that get built are given a shoutout.' ] }
      ] },

    { key: 'csSignals', label: 'CS signals', checked: '21 Dec 2026',
      detail: [
        { h: 'What a rising signal means', items: [
          'Many not-received on one product \u2192 a route or a supplier problem, not a CS problem.',
          'Many not-as-described on one product \u2192 the listing is overselling it; fix the listing.',
          'A spike on one account \u2192 check that account\u2019s dispatch and tracking before blaming the market.'] },
        { h: 'How a signal behaves', rows: [
          ['Where it sits', 'Above the greeting \u2014 signals are meant to be the loudest thing on a screen.'],
          ['How it leaves', 'When that person acknowledges it.'],
          ['Money rows', 'Only to profit-cleared roles; a lister gets the returns card with counts and reasons and no money keys at all, laid out so those rows are absent rather than empty.'],
          ['An unknown item', 'Carries the listing\u2019s title and is shown as a title.'] ] }
      ],
      what: 'What the customer-service feed wants somebody to look at today, pinned until it is acknowledged.',
      who: 'CS, Team Lead, Management', source: 'The signals feed',
      flow: [
        { k: 'auto', t: 'A signal is raised and pinned above everything', d: 'Returns, cases, anything that has moved far enough to need eyes.' },
        { k: 'person', t: 'You acknowledge it and it comes down', d: 'For you \u2014 not for everybody.' },
        { k: 'stop', t: 'Money rows are sent only to roles cleared for money', d: 'A lister receives the same returns card with counts and reasons and no money keys at all, and the card is built so those rows are absent rather than empty.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'A signal is meant to be <b>the loudest thing on the screen</b>, so it sits above the greeting.',
          'Where the listing number is unknown the signal carries the <b>title</b>, shown as a title.' ] }
      ] },

    { key: 'csDesk', label: 'Customer service desk', checked: '21 Dec 2026',
      detail: [
        { h: 'What it settles', rows: [
          ['Who answered', 'By name and time \u2014 so a case is never answered twice.'],
          ['What it cost', 'The earning, the refund and the replacement cost sit on the same card.'],
          ['Whether it is really closed', 'A case with money unresolved is open, whatever eBay\u2019s status says.'] ] },
        { h: 'What eBay is asked, live', rows: [
          ['Open cases', 'Every case, return and item-not-received, with the respond-by clock eBay itself is counting.'],
          ['Messages', 'Unanswered buyer messages, so nothing waits unseen.'],
          ['Seller standards', 'eBay\u2019s own verdict on the account, in their words.'],
          ['Violations', 'Printed <b>verbatim</b> \u2014 a reworded policy notice is one you cannot act on.'],
          ['Who may open it', 'CS plus Management and Ops Head, enforced server-side.'] ] },
        { h: 'How it differs from the other CS screens', items: [
          'This desk answers <b>\u201cwhat does eBay say right now\u201d</b>. The sheet-driven screens keep the human workflow.'] }
      ],
      what: 'What eBay says right now: every open case, return and not-received, with its respond-by clock.',
      who: 'CS, Management, Ops Head', source: 'eBay direct \u2014 post-order, trading and analytics',
      flow: [
        { k: 'auto', t: 'Every open case is read from eBay', d: 'With the clock eBay itself is counting down.' },
        { k: 'auto', t: 'Unanswered buyer messages sit beside them', d: 'So nothing is waiting unseen.' },
        { k: 'auto', t: 'eBay\u2019s own seller-standards verdict is shown', d: 'Their judgement of the account, in their words.' },
        { k: 'auto', t: 'Listing violations are printed verbatim', d: 'Never paraphrased \u2014 a reworded policy notice is a policy notice you cannot act on.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'This desk answers <b>\u201cwhat does eBay say right now\u201d</b>. The sheet-driven CS screens keep the human workflow.',
          'Roles are enforced on the server, not on the screen.' ] }
      ] },

    { key: 'csReplyDesk', label: 'CS Reply desk', checked: '21 Dec 2026',
      detail: [
        { h: 'House style, from the team\u2019s own playbook', items: [
          'Open with <b>Hello,</b> \u2014 never a first name taken from the eBay handle.',
          'Say the thing plainly, then say what happens next, then say when.',
          'One message does one job. A message offering two outcomes gets neither.',
          'A courier-confirmed loss gets the single message naming <b>replacement or refund</b> \u2014 that is the policy wording and it is not improvised.'] },
        { h: 'The three desks', rows: [
          ['CS Reply', 'v1.7 \u2014 <b>80 scenarios</b>, the everyday answers.'],
          ['Defense', 'v1.8 \u2014 <b>69 scenarios</b>, staged appeal flows with tips.'],
          ['AliExpress recovery', 'v1.2 \u2014 <b>39 scenarios</b> plus per-order recovery trackers.'] ] },
        { h: 'Rules', items: [
          'The playbooks are the team\u2019s own, word for word, and Management edits them <b>in the portal</b> \u2014 they are not frozen in a document somebody has to re-upload.',
          '<b>Every copy is logged</b>, which is what makes usage a live dashboard instead of a guess.',
          'Money on these desks is <b>operational</b> \u2014 eBay refunds, AliExpress recoveries \u2014 and is labelled so; book profit stays on the Sales analysis pages.',
          'The same playbook is the house style of every drafted reply overnight, so the automatic and the human answers sound like one company.'] }
      ],
      what: 'The team\u2019s own reply playbook as a live desk \u2014 eighty scenarios, each with the message to send.',
      who: 'CS, Team Lead, Management, Ops Head', source: 'The playbook, kept in the Engine and editable in the portal',
      flow: [
        { k: 'person', t: 'You find the scenario', d: 'The playbook is the team\u2019s own, word for word.' },
        { k: 'person', t: 'You copy the reply', d: 'And every copy is logged, so what the team actually uses is visible rather than assumed.' },
        { k: 'person', t: 'Management can edit the playbook in the portal', d: 'It is not frozen in a document somebody has to re-upload.' },
        { k: 'auto', t: 'The same playbook is the house style of every drafted reply', d: 'The overnight customer-service drafts are written in it, so the automatic and the human answers sound like one company.' }
      ],
      bullets: [
        { h: 'The three desks', items: [
          '<b>CS Reply</b> \u2014 80 scenarios, the everyday answers.',
          '<b>Defense</b> \u2014 69 scenarios, the staged appeals against eBay, with tips.',
          '<b>AliExpress recovery</b> \u2014 39 scenarios and the per-order recovery trackers.' ] },
        { h: 'Rules', items: [
          'Money on these desks is <b>operational</b> \u2014 eBay refunds, AliExpress recoveries \u2014 and is labelled as such. The book\u2019s profit stays on the Sales analysis pages.',
          'Every copy is logged, which is what makes usage a live dashboard instead of a guess.' ] }
      ] },

    { key: 'csDefenseDesk', label: 'Defense desk', checked: '21 Dec 2026',
      detail: [
        { h: 'Defending without lying', items: [
          'Evidence first: the tracking, the listing wording, the photo the buyer sent.',
          'If we are wrong, pay quickly \u2014 a defended case we lose costs more than the refund did.',
          'Never argue a delivery that the tracking does not actually show.'] },
        { h: 'What it covers', rows: [
          ['Scenarios', '<b>69</b>, each with its own wording.'],
          ['Staged', 'An appeal that skips a stage is usually refused \u2014 so the order matters.'],
          ['When to use it', 'A defect, a case decided against us, a policy notice.'],
          ['Edited by', 'Management, in the portal. Every copy is logged.'] ] }
      ],
      what: 'How we answer eBay when eBay is the one asking: sixty-nine scenarios with their staged appeals.',
      who: 'CS, Team Lead, Management, Ops Head', source: 'The defense playbook, in the Engine',
      flow: [
        { k: 'person', t: 'You find the situation', d: 'A defect, a case decided against us, a policy notice.' },
        { k: 'auto', t: 'The appeal comes in stages', d: 'Each with its own wording, because an appeal that skips a stage is usually refused.' },
        { k: 'person', t: 'You send it and record it', d: 'The copy is logged like every other.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>69 scenarios</b>, staged \u2014 the order matters.',
          'The wording is the team\u2019s own and is edited in the portal, by Management.' ] }
      ] },

    { key: 'csRecoveryDesk', label: 'AliExpress recovery', checked: '21 Dec 2026',
      detail: [
        { h: 'When it is worth claiming', items: [
          'The supplier sent the wrong item, nothing, or a broken one \u2014 with the evidence we already took for the buyer.',
          'Claim on the <b>AliExpress order</b>, not on the eBay case; they are separate clocks.',
          'Recovery never delays the buyer: the buyer is made right first, and the claim runs behind it.'] },
        { h: 'What it covers', rows: [
          ['Scenarios', '<b>39</b> \u2014 lost, broken, never sent, wrong item.'],
          ['The tracker', 'One per order, fed by the live order truth, so a recovery is followed to its end rather than opened and forgotten.'],
          ['The money', 'Operational, labelled as such, and kept out of the profit books.'] ] }
      ],
      what: 'Getting the money back from the supplier when an order goes wrong \u2014 with a tracker per order.',
      who: 'CS, Team Lead, Management, Ops Head', source: 'The recovery playbook plus the live order truth',
      flow: [
        { k: 'person', t: 'An order goes wrong', d: 'Lost, broken, never sent, wrong item.' },
        { k: 'person', t: 'You open the matching scenario', d: 'Thirty-nine of them, each with what to say to the supplier.' },
        { k: 'auto', t: 'A tracker is kept per order', d: 'Fed by the live order truth, so recovery is followed to its end rather than opened and forgotten.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>39 scenarios</b> and a <b>tracker per order</b>.',
          'Recoveries are <b>operational money</b>, labelled as such and kept out of the profit books.' ] }
      ] },

    { key: 'returns', label: 'Returns & INAD', checked: '21 Dec 2026',
      detail: [
        { h: 'What decides the money', rows: [
          ['Who pays the postage', 'Our fault \u2014 we do. Buyer changed their mind \u2014 they do, if the listing says so.'],
          ['Is it worth having back', 'Often it is not: a low-value item costs more to return than to write off.'],
          ['When the refund lands', 'As soon as it is accepted \u2014 and it must be written into the books the same day.'],
          ['Where it is recorded', 'The month\u2019s RETURNS workbook, that account\u2019s tab, through the one bridge.'] ] },
        { h: 'The vocabulary \u2014 kept exactly as the team writes it', rows: [
          ['The case tab', '19 columns, ALL CAPS, including <b>\u201cE-BEY ORDER NUMBER\u201d</b>.'],
          ['Its dropdowns', 'Carry \u201cITEM NOT RECIEVED\u201d and \u201cACCPETED\u201d \u2014 those spellings are the vocabulary and are never corrected here.'],
          ['Header echo', 'Every dropdown repeats its own header as the first option \u2014 a Sheets export artefact, a prompt, not a value \u2014 so it is dropped from each list.'],
          ['The \u201cEMAIL\u201d column', '<b>Not a buyer address.</b> It names the purchasing account that paid, and is labelled that way.'],
          ['The cost', 'Spelled \u201cALI EXPRESS COST\u201d on the case tab and \u201cAliexpress Cost\u201d on the Central Main Sheet \u2014 the page reads one and writes the other, deliberately.'] ] },
        { h: 'Rules', items: [
          'Every return also lands on its account\u2019s tab of the month\u2019s returns workbook \u2014 one lock per request, taken one at a time.',
          'A <b>closed return is not a refund</b>: the order\u2019s own refund record is the truth.'] }
      ],
      what: 'The nineteen-column returns and refunds case, and the live feed of what is coming back.',
      who: 'CS, Team Lead, Management', source: 'The returns workbook and the live central data',
      flow: [
        { k: 'person', t: 'A case is opened on the row', d: 'In the workbook\u2019s own nineteen columns.' },
        { k: 'auto', t: 'The live data is read beside it', d: 'So the case is costed against what the order actually was, not against a memory of it.' },
        { k: 'stop', t: 'The sheet\u2019s spellings are the vocabulary', d: 'Its own headings and dropdowns are used exactly as the team wrote them \u2014 misspellings included \u2014 because correcting them here would stop matching the sheet the team reads.' },
        { k: 'stop', t: 'The \u201cemail\u201d column is not a buyer\u2019s address', d: 'It names the purchasing account that paid, and is labelled that way. It is never presented as buyer contact.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Every return also lands on its account\u2019s tab of the month\u2019s returns workbook.',
          'A <b>closed return is not a refund</b> \u2014 the order\u2019s own refund record is the truth.',
          'The cost is spelled one way on the case tab and another on the main sheet; the page reads one and writes the other on purpose.' ] }
      ] },

    { key: 'refunds', label: 'Refunds', checked: '21 Dec 2026',
      detail: [
        { h: 'Judging a refund', items: [
          'Read the <b>order earning</b>, not the sale price \u2014 that is what the refund actually costs us.',
          'A partial refund keeps the sale and the feedback; a full one usually loses both. Choose deliberately.',
          'Refunds land late: the books missed every refund more than six days after sale until 16 December, which hid <b>1,095 refunds and \u00a310,108</b> since June.',
          'The 120-day walk exists because a refund can arrive months after the sale \u2014 so a closed month can still move.'] },
        { h: 'The two halves', rows: [
          ['Apply', 'A CS agent: order, amount, reason, comment.'],
          ['Approve', 'Management \u2014 nothing is refunded on one person\u2019s say-so.'],
          ['Record', 'The approval becomes the handler\u2019s task by itself; recording the eBay refund completes it.'],
          ['The money half', 'Every refund <b>eBay actually paid back</b>: date to date, account to account, this month against last, with each one\u2019s history.'],
          ['Why both', 'The money half is eBay\u2019s own record, so a refund somebody forgot to record still appears.'] ] },
        { h: 'The fix of 16 December 2026', items: [
          'The books used to miss <b>every refund more than six days after the sale</b> \u2014 1,095 of them, \u00a310,108 since June \u2014 and counted the fee credit twice.',
          'Now an hourly <b>120-day walk</b> with explicit end dates (90-day cap) catches them; all 56 months were re-verified.'] }
      ],
      what: 'Two things on one page: the request trail for a refund, and every refund eBay actually paid back.',
      who: 'CS applies \u00b7 Management approves \u00b7 a handler records', source: 'The request store and eBay\u2019s own finances feed',
      flow: [
        { k: 'person', t: 'A CS agent applies', d: 'The order, the amount, the reason, a comment.' },
        { k: 'person', t: 'Management approves or rejects', d: 'Nothing is refunded on one person\u2019s say-so.' },
        { k: 'auto', t: 'An approval becomes the handler\u2019s task by itself', d: 'Nobody has to remember to pass it on.' },
        { k: 'person', t: 'The handler records the eBay refund', d: 'Which completes the task.' },
        { k: 'auto', t: 'The money half shows what eBay really paid back', d: 'Date to date, account to account, this month against last, with the history of each one \u2014 read from eBay, not from the request list.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>Apply \u2192 approve \u2192 record.</b> Three people, three steps, no shortcut.',
          'The money half is <b>eBay\u2019s own record</b>, so a refund somebody forgot to record still appears.',
          'Refunds more than six days after the sale used to be missed entirely \u2014 the books now walk 120 days every hour to catch them.' ] }
      ] },

    { key: 'inbox', label: 'Inbox', checked: '21 Dec 2026',
      detail: [
        { h: 'What to do with a message', items: [
          'Answer, or turn it into a case \u2014 never leave it read and unanswered.',
          'A pre-sale question answered quickly is the cheapest sale there is.',
          'Silence over the threshold is itself a signal, and the CS page raises it.'] },
        { h: 'How it behaves', rows: [
          ['Sending', 'Appears at once and is confirmed behind the scenes \u2014 no full reloads, ever.'],
          ['New messages', 'Checked every <b>30 seconds</b>, 30 messages to a page.'],
          ['Who can read a thread', '<b>Its two participants, and nobody else</b> \u2014 including people who can open every other page. Enforced on the server.'],
          ['Kept', 'An inbox is a record, not a chat that scrolls away.'] ] }
      ],
      what: 'The staff inbox \u2014 messages between two people in the company.',
      who: 'Everyone', source: 'The Engine\u2019s message store',
      flow: [
        { k: 'person', t: 'You write and send', d: 'The message appears at once and is confirmed behind the scenes.' },
        { k: 'auto', t: 'New messages arrive without a reload', d: 'Checked every thirty seconds, thirty messages to a page \u2014 the page never reloads itself under you.' },
        { k: 'stop', t: 'A thread is readable by its two participants only', d: 'Enforced on the server, not by hiding it on the screen.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Two participants, and <b>nobody else</b> \u2014 including people who can open every other page.',
          'Messages are kept; an inbox is a record, not a chat that scrolls away.' ] }
      ] },

    { key: 'feedback', label: 'Feedback', checked: '21 Dec 2026',
      detail: [
        { h: 'Acting on a bad one', items: [
          'Read it against the order: late, broken, or not as described each need a different answer.',
          'A revision request is asked once, politely, after the problem is actually fixed \u2014 not before.',
          'Repeated bad feedback on one product is a product decision, not a CS one.'] },
        { h: 'What it shows', rows: [
          ['Each account\u2019s card', 'Score and positive percentage, as the Seller Hub shows them.'],
          ['Counts', 'Positive, neutral and negative for today \u00b7 yesterday \u00b7 30 days.'],
          ['Every negative', 'In full \u2014 the score alone never tells you what to fix.'],
          ['On arrival', 'A negative <b>letters Management and CS straight away</b>, before anybody opens this page.'] ] }
      ],
      what: 'Every account\u2019s feedback score, how today, yesterday and the last thirty days went, and the full text of every negative.',
      who: 'CS, Team Lead, Management, Ops Head', source: 'eBay\u2019s own feedback',
      flow: [
        { k: 'auto', t: 'Each account\u2019s card is read from eBay', d: 'Score and positive percentage, as the Seller Hub shows them.' },
        { k: 'auto', t: 'Positive, neutral and negative are counted', d: 'Today, yesterday, and over thirty days.' },
        { k: 'auto', t: 'A negative letters Management and CS the moment it lands', d: 'Before anybody opens this page \u2014 the page is where you then read the whole thing.' },
        { k: 'person', t: 'You read the detail and answer it', d: 'A negative is a case, not a statistic.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Negatives are <b>letter-ed on arrival</b>, not discovered later.',
          'The full text of every negative is kept \u2014 the score alone never tells you what to fix.' ] }
      ] },

    { key: 'tools', label: 'Tools', checked: '21 Dec 2026',
      detail: [
        { h: 'Before using one', items: [
          'Know what the tool writes and where \u2014 a tool that writes to a sheet is a change, not a lookup.',
          'If a tool and a page disagree, the page that owns the data is right.'] },
        { h: 'How it is kept safe', rows: [
          ['Who may open what', 'The server decides. A tool your role may not use is <b>left out</b> of the list, not shown greyed.'],
          ['Where the tool lives', 'Inside the authenticated answer \u2014 the page knows no file id, no link and no path, so nothing can be opened from outside the portal.'],
          ['The descriptions', 'Each card\u2019s line is the tool\u2019s <b>own</b> strapline, even where the tool calls itself something different from what the company calls it.'] ] }
      ],
      what: 'The company\u2019s own tools, opened safely inside the portal.',
      who: 'Whoever the server lets open each one', source: 'The tools are served inside the authenticated answer',
      flow: [
        { k: 'auto', t: 'The server decides which tools you may open', d: 'A tool your role may not use is <b>left out</b> of the list rather than shown greyed \u2014 you never see a door you cannot walk through.' },
        { k: 'person', t: 'You open one and it runs in the page', d: 'Inside a frame, in the portal.' },
        { k: 'stop', t: 'The page knows no address', d: 'No file id, no link, no path \u2014 the tool itself arrives inside the authenticated answer and is written straight into the frame, so nothing can be opened from outside the portal.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'A tool you may not open <b>does not appear</b>.',
          'Each card\u2019s description is the tool\u2019s own words, even where the tool calls itself something different from what the company calls it.' ] }
      ] },

    { key: 'rules', label: 'Rules & SOPs', checked: '21 Dec 2026',
      detail: [
        { h: 'How to use it', items: [
          'This page is the written policy; <b>All instructions</b> is what the system actually does. Where they differ, say so \u2014 one of the two is out of date.',
          'A rule nobody can find is a rule nobody follows: if you had to ask, it belongs here.'] },
        { h: 'The difference, in one line', rows: [
          ['Rules &amp; SOPs', 'How <b>we</b> work \u2014 the company\u2019s law, written by Management.'],
          ['All instructions', 'How <b>the portal</b> works \u2014 this page.'],
          ['Why they sit together', 'Both are in the Library, so a person looking for \u201cthe rule\u201d finds the right kind.'],
          ['The rota', 'Lives on the same file, for Management and the Ops Head.'] ] }
      ],
      what: 'The company\u2019s living law \u2014 the rules Management writes for people to follow.',
      who: 'Everyone reads \u00b7 Management publishes', source: 'Published in the portal',
      flow: [
        { k: 'person', t: 'Management writes or changes a rule', d: 'And it is live for everybody at once.' },
        { k: 'person', t: 'Everybody reads it here', d: 'One place, so nobody is following a version from a chat message.' },
        { k: 'stop', t: 'This is the company\u2019s law, not the system\u2019s', d: 'What <b>people</b> must do. All instructions \u2014 the page you are reading \u2014 is what the <b>system</b> does. The two sit side by side in the Library on purpose.' }
      ],
      bullets: [
        { h: 'The difference, in one line', items: [
          '<b>Rules &amp; SOPs</b> = how we work. <b>All instructions</b> = how the portal works.',
          'The rota lives on the same file, for Management and the Ops Head.' ] }
      ] },

    { key: 'overviewExtras', label: 'Extras \u00b7 Live listings', checked: '21 Dec 2026',
      detail: [
        { h: 'What it is good for', items: [
          'A quick live count of what is actually listed, per account, without opening Seller Hub.',
          'A sudden fall in live listings is an account problem, not a sales problem \u2014 check it here first.'] },
        { h: 'What moved, and what did not', rows: [
          ['What moved', 'The live-listings table and the settled-days sales split \u2014 the sections that outgrew the Business overview.'],
          ['When', '21 November 2026, on the owner\u2019s instruction, under an Extras heading at the end of the sidebar.'],
          ['The pages themselves', '<b>Unchanged</b>, and every one stays reachable by its own address.'],
          ['Who sees the move', 'Management and the Ops Head only \u2014 staff keep each page inside its department until the owner retires it.'] ] }
      ],
      what: 'What left the Business overview: the live-listings table and the settled-days sales split.',
      who: 'Management and Ops Head', source: 'The same feeds the Business overview uses',
      flow: [
        { k: 'auto', t: 'Sections that outgrew the overview moved here', d: 'On the owner\u2019s instruction, under an Extras heading at the end of the sidebar.' },
        { k: 'auto', t: 'The pages themselves were not changed', d: 'They are the same screens, in a quieter place \u2014 and every one stays reachable by its own address.' },
        { k: 'stop', t: 'Only Management and the Ops Head see the move', d: 'Staff keep each page inside its own department until the owner retires it.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Moving a page to Extras <b>changes nothing about the page</b>.',
          'Hidden from a sidebar has never meant blocked \u2014 a direct link still opens it for anyone whose role may see it.' ] }
      ] },

    { key: 'instructions', label: 'All instructions (this page)', checked: '21 Dec 2026',
      detail: [
        { h: 'How to keep it true', items: [
          'When a rule, a timing, a threshold or a job\u2019s slot changes, its entry here changes <b>in the same commit</b>, and the checked date moves to the day it was re-read.',
          'A new page gets a new entry, in SECTIONS and in its department \u2014 or it will not appear in the index.',
          'Nothing here is written from memory: every entry was read off the running system.'] },
        { h: 'How to read it', rows: [
          ['Workflow', 'Reading a page for the first time \u2014 follow the line, station by station.'],
          ['Bullet points', 'Checking one fact in a hurry.'],
          ['Both', 'Learning a page properly \u2014 the line on the left, the rules on the right.'],
          ['The detail sheet', 'Under either: the numbers, the timings, the exact words, and what catches people out.'],
          ['The search', 'Reads every rule on every page and gives back the sentence it found, with the word lit.'] ] },
        { h: 'How it stays true', items: [
          'Every entry was written from the code, the Engine\u2019s own constants and the operations handbook \u2014 never from memory.',
          'Each carries the day it was last checked against the running system.',
          'The repository\u2019s standing law: a change to a rule, a timing, a threshold or a page changes its entry <b>in the same commit</b>.',
          'A new page gets a new entry and a place in its department; a deleted page loses its one.'] }
      ],
      what: 'The page you are reading: every rule the portal runs, page by page, as a workflow and as bullet points.',
      who: 'Everyone', source: 'Written from the code itself, and kept in step with it by law',
      flow: [
        { k: 'person', t: 'You press a department, then a page', d: 'Then choose how to read it \u2014 workflow, bullet points, or both.' },
        { k: 'auto', t: 'Nothing here is fetched', d: 'The page holds its own content, so it opens instantly and still reads when every feed is down.' },
        { k: 'auto', t: 'Every entry carries the day it was last checked', d: 'Against the running system \u2014 not against anybody\u2019s memory.' },
        { k: 'stop', t: 'It is kept current by law, not by memory', d: 'The repository\u2019s own standing rules say that when a rule, a timing, a threshold or a page changes, the matching entry here changes in the same commit. A rule that runs and is not written here is a rule nobody can follow.' }
      ],
      bullets: [
        { h: 'How to use it', items: [
          'Reading a page for the first time? <b>Workflow.</b> Checking one fact? <b>Bullet points.</b> Learning a page properly? <b>Both.</b>',
          'A question in the workflow shows its outcomes as two chips \u2014 that is the decision, written out.' ] },
        { h: 'How it stays true', items: [
          'Every entry was written from the code, the Engine\u2019s own constants and the operations handbook \u2014 never from memory.',
          'A new page gets a new entry; a page that is deleted loses its one.' ] }
      ] },

    { key: 'clock', label: 'The clock behind everything', checked: '21 Dec 2026',
      detail: [
        { h: 'Why the slots are where they are', rows: [
          ['Nothing heavy in UK daytime', 'The office is working; the sheets are being written by people.'],
          ['00:01', 'INR escalations \u2014 the first legal minute of the day.'],
          ['02:00', 'The sixteen checks, after the books have closed and before anybody reads them.'],
          ['06:00', 'Advertising revisions \u2014 the first minute outside quiet hours.'],
          ['Midnight UK', 'The lister top-up to twelve, so desks are full when the day starts.'],
          ['03:00 UK', 'The buying day turns \u2014 the second shift\u2019s orders belong to the new day.'] ] },
        { h: 'When a slot is missed', items: [
          'A nightly job that has not run in 26 hours is re-run by the sentinel \u2014 once.',
          'If it is still missing, that is a failure, not a delay, and the 02:00 battery files a letter for it.',
          'Every decision on this clock is <b>UK time</b>, Europe/London, and that includes what counts as midnight.'] },
        { h: 'Every two minutes', rows: [
          ['The advertising sampler', 'Takes a reading of every watched listing.'],
          ['Customer service', 'Each account\u2019s eBay inbox is checked; a pressed refund still waiting is finished.'],
          ['Order costs', 'Refreshed on the Order processing board.'] ] },
        { h: 'Every five and fifteen minutes', rows: [
          ['Every 5 minutes', 'Orders, ad data and open cases synced \u00b7 the CPC audit \u00b7 the tracking board warmed.'],
          ['At :04, :09, :14\u2026', 'Parcels traced \u00b7 live traffic sampled \u00b7 the advertising pages warmed.'],
          ['Every 15 minutes', 'Reports relayed to the sheets \u00b7 ended listings marked \u00b7 violations \u00b7 sleep watch \u00b7 tracking backfill \u00b7 supplier links \u00b7 go-live fill \u00b7 hunt sourcing fill.'],
          ['At :01 past each quarter', 'The advertising peak switch.'] ] },
        { h: 'Every hour', rows: [
          [':00', 'Peak plan \u00b7 lister top-up \u00b7 finances \u00b7 customer service \u00b7 returns sheet feed \u00b7 stock \u00b7 late deliveries \u00b7 standards.'],
          [':20', 'Roll-ups and the traffic quota.'],
          [':30', 'Revision watch \u00b7 standards \u00b7 the unprocessed-order chase \u00b7 the CS refund box.'],
          [':32 \u00b7 :33', 'Supplier fill and the no-supplier scan \u00b7 alert acknowledgements, the uncampaigned digest and the dark-account watch.'],
          [':37 \u00b7 :40', 'The hourly advertising rule \u00b7 listings and traffic from eBay.'],
          [':50', 'Marketing \u00b7 feedback \u00b7 alerts \u00b7 policy scan.'] ] },
        { h: 'Overnight', rows: [
          ['21:59', 'Advertising night pause \u2014 state stored first.'],
          ['23:30', 'The advertising day boundary.'],
          ['00:01 \u00b7 00:05', 'Customer-service escalation \u00b7 the resume and the new-listing campaigns.'],
          ['01:30 \u00b7 02:10', 'The CS policy gate \u00b7 the validation battery, the backup, roll-ups and the self-test.'],
          ['03:00 \u00b7 04:12', 'The CS guards \u00b7 the courier claim.'],
          ['05:20 \u00b7 05:55', 'Advertising truth, profiles, forecast, report and ROAS \u00b7 decisions, carry, analyst and apply.'],
          ['06:01', 'Everything restored exactly as it was at 21:59.'] ] },
        { h: 'Why the timings look odd', items: [
          'Only <b>two jobs may write to eBay</b> \u2014 the advertising sampler and the peak switch \u2014 and each has an invocation of its own so a busy slot cannot starve it.',
          'A slot only <b>offers</b> a turn; whether the job takes it depends on eBay\u2019s stated quota and the part of the day.',
          'A missed tick costs nothing: a job compares what it wants with what it believes and puts things right next time, rather than replaying a missed boundary.'] }
      ],
      what: 'What the system does by itself, and when. Every one of these runs whether anybody is logged in or not.',
      who: 'Nobody presses these', source: 'The Engine\u2019s own timetable',
      flow: [
        { k: 'auto', t: 'Every 2 minutes', d: 'The advertising sampler takes a reading \u00b7 each account\u2019s eBay inbox is checked \u00b7 the order costs refresh \u00b7 a pressed refund still waiting is finished.' },
        { k: 'auto', t: 'Every 5 minutes', d: 'Orders, ad data and open cases are synced \u00b7 the live traffic sample is taken \u00b7 parcels are traced \u00b7 the advertising rules tick.' },
        { k: 'auto', t: 'Every 15 minutes', d: 'The books are mirrored to the Engine \u00b7 ended listings marked \u00b7 ad items re-read \u00b7 supplier links watched \u00b7 the peak switch runs one minute past each quarter.' },
        { k: 'auto', t: 'Every hour', d: ':20 the roll-ups and the traffic quota \u00b7 :30 revision watch and the unprocessed-order chase \u00b7 :32 supplier fill \u00b7 :37 the hourly advertising rule \u00b7 :40 listings and traffic \u00b7 :50 marketing, feedback and alerts.' },
        { k: 'auto', t: 'Overnight', d: '21:59 the advertising night pause \u00b7 23:30 the day boundary \u00b7 00:01 customer-service escalation \u00b7 00:05 the resume and new-listing campaigns \u00b7 01:30 the CS policy gate \u00b7 02:10 the validation battery and the backup \u00b7 03:00 the CS guards \u00b7 04:12 the courier claim \u00b7 05:20 and 05:55 the advertising analysis \u00b7 06:01 everything restored.' },
        { k: 'stop', t: 'Two jobs may write to eBay \u2014 and only two', d: 'The advertising sampler and the peak switch. Each has an invocation of its own so a busy slot can never starve it, and neither may act inside the quiet hours 22:00\u201306:00.' }
      ],
      bullets: [
        { h: 'Why the timings look odd', items: [
          'A job that can <b>write to eBay</b> is never put in a crowded slot \u2014 if the slot runs out of budget, the write would silently never happen.',
          'The slot only <b>offers</b> a turn; whether the job takes it depends on the quota eBay states and on the part of the day.',
          'A missed tick costs nothing: the job compares what it wants with what it believes and puts things right on the next tick, rather than replaying a missed boundary.' ] },
        { h: 'Healing', items: [
          'An hourly sentinel re-runs any nightly job gone stale past <b>26 hours</b>.',
          'A failed nightly backup letters Management by itself, and the battery rings if no backup stamp lands within 26 hours.' ] }
      ] }
  ];

  /* ------------------------------------------------------------------ the look
     A documentation studio, not another dark card page: a standing index rail on the left, an
     editorial spread on the right, and the workflow drawn as a line with numbered stations. Each
     department carries its own accent, so you always know where you are by colour alone. */
  VIEW_CSS.push([
    '@keyframes ixRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}',
    '@keyframes ixPulse{0%,100%{box-shadow:0 0 0 0 var(--acc-glow)}50%{box-shadow:0 0 0 7px transparent}}',
    '@keyframes ixDraw{from{transform:scaleY(0)}to{transform:scaleY(1)}}',

    '.ix{--acc:var(--gold-b);--acc-soft:rgba(233,169,60,.13);--acc-glow:rgba(233,169,60,.32)}',
    '.ix.d-blue{--acc:var(--blue);--acc-soft:rgba(61,155,240,.13);--acc-glow:rgba(61,155,240,.3)}',
    '.ix.d-gold{--acc:var(--gold-b);--acc-soft:rgba(233,169,60,.13);--acc-glow:rgba(233,169,60,.32)}',
    '.ix.d-warn{--acc:var(--warn);--acc-soft:rgba(255,159,67,.13);--acc-glow:rgba(255,159,67,.3)}',
    '.ix.d-ok{--acc:var(--ok);--acc-soft:rgba(63,207,142,.13);--acc-glow:rgba(63,207,142,.3)}',
    '.ix.d-bad{--acc:var(--bad);--acc-soft:rgba(240,96,90,.13);--acc-glow:rgba(240,96,90,.3)}',
    '.ix{display:grid;grid-template-columns:254px minmax(0,1fr);gap:30px;align-items:start;max-width:1320px}',

    /* ---------- the index rail ---------- */
    '.ix-rail{position:sticky;top:8px;max-height:calc(100vh - 40px);overflow:auto;padding-right:4px;',
    '  scrollbar-width:thin}',
    '.ix-rail::-webkit-scrollbar{width:6px}.ix-rail::-webkit-scrollbar-thumb{background:var(--gold-line);border-radius:9px}',
    '.ix-brand{font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;color:var(--text-3);',
    '  margin:2px 0 13px;display:flex;align-items:center;gap:8px}',
    '.ix-brand s{text-decoration:none;flex:1;height:1px;background:var(--gold-line)}',
    '.ix-find{display:block;width:100%;border:1px solid var(--gold-line);background:var(--panel);border-radius:12px;',
    '  padding:10px 14px;color:var(--text);font:inherit;font-size:12.5px;font-weight:600;outline:none;margin-bottom:14px}',
    '.ix-find::placeholder{color:var(--text-3)}',
    '.ix-find:focus{border-color:var(--gold-line-hi);box-shadow:var(--glow-gold)}',
    '.ix-dept{width:100%;display:flex;align-items:center;gap:9px;text-align:left;border:0;background:none;',
    '  padding:9px 10px;border-radius:10px;font:inherit;font-size:12.5px;font-weight:700;color:var(--text-2);',
    '  cursor:pointer;transition:background .15s,color .15s}',
    '.ix-dept:hover{background:rgba(255,255,255,.04);color:var(--text)}',
    '.ix-dept s{text-decoration:none;width:8px;height:8px;border-radius:3px;background:var(--dc);flex:0 0 auto;',
    '  transition:transform .2s}',
    '.ix-dept i{font-style:normal;margin-left:auto;font-size:10px;font-weight:800;color:var(--text-3)}',
    '.ix-dept.open{color:var(--text)}.ix-dept.open s{transform:scale(1.35)}',
    '.ix-pages{margin:1px 0 7px 18px;padding-left:11px;border-left:1px solid var(--gold-line);',
    '  animation:ixRise .3s cubic-bezier(.2,.8,.2,1) both}',
    '.ix-page{position:relative;display:block;width:100%;text-align:left;border:0;background:none;font:inherit;',
    '  font-size:12px;font-weight:600;color:var(--text-3);padding:6px 9px;border-radius:8px;cursor:pointer;',
    '  line-height:1.4;transition:color .14s,background .14s,transform .14s}',
    '.ix-page:hover{color:var(--text-2);background:rgba(255,255,255,.035);transform:translateX(2px)}',
    '.ix-page.on{color:var(--text);background:var(--acc-soft);font-weight:800}',
    '.ix-page.on:before{content:"";position:absolute;left:-12px;top:7px;bottom:7px;width:2px;border-radius:2px;background:var(--acc)}',
    '.ix-res{display:block;width:100%;text-align:left;border:1px solid var(--gold-line);background:var(--panel);',
    '  border-radius:11px;padding:9px 11px;margin-bottom:7px;font:inherit;cursor:pointer;transition:border-color .15s,transform .15s}',
    '.ix-res:hover{border-color:var(--gold-line-hi);transform:translateX(2px)}',
    '.ix-res u{text-decoration:none;display:block;font-size:12px;font-weight:800;color:var(--text)}',
    '.ix-res span{display:block;margin-top:3px;font-size:10.5px;line-height:1.5;color:var(--text-3);font-weight:600}',
    '.ix-res em{font-style:normal;color:var(--gold-a);font-weight:800}',
    '.ix-none{font-size:12px;color:var(--text-3);font-weight:600;padding:10px 2px}',

    /* ---------- the landing ---------- */
    '.ix-hero{position:relative;overflow:hidden;border:1px solid var(--gold-line);border-radius:22px;',
    '  padding:38px 36px 34px;margin-bottom:22px;background:',
    '  radial-gradient(900px 300px at 12% -40%,rgba(246,208,107,.15),transparent 70%),',
    '  linear-gradient(150deg,rgba(61,155,240,.07),transparent 55%),var(--panel)}',
    '.ix-hero:after{content:"";position:absolute;inset:0;opacity:.5;pointer-events:none;background-image:',
    '  linear-gradient(rgba(255,255,255,.022) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.022) 1px,transparent 1px);',
    '  background-size:34px 34px;mask-image:linear-gradient(160deg,#000,transparent 65%);',
    '  -webkit-mask-image:linear-gradient(160deg,#000,transparent 65%)}',
    '.ix-hero h1{position:relative;font-size:40px;line-height:1.02;letter-spacing:-.03em;font-weight:800;margin:0 0 12px}',
    '.ix-hero h1 em{font-style:normal;background:linear-gradient(96deg,var(--gold-a),var(--gold-b) 52%,#B66F1F);',
    '  -webkit-background-clip:text;background-clip:text;color:transparent}',
    '.ix-hero p{position:relative;max-width:640px;margin:0;font-size:14.5px;line-height:1.7;color:var(--text-2);font-weight:600}',
    '.ix-stats{position:relative;display:flex;gap:26px;flex-wrap:wrap;margin-top:24px;padding-top:20px;',
    '  border-top:1px solid var(--gold-line)}',
    '.ix-stat b{display:block;font-size:24px;font-weight:800;letter-spacing:-.025em;color:var(--gold-a);line-height:1}',
    '.ix-stat span{display:block;margin-top:5px;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;',
    '  color:var(--text-3);font-weight:800}',
    '.ix-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(236px,1fr));gap:13px}',
    '.ix-dcard{position:relative;overflow:hidden;text-align:left;border:1px solid var(--gold-line);border-radius:17px;',
    '  background:linear-gradient(165deg,var(--dsoft),transparent 62%),var(--panel);padding:17px 18px 16px;font:inherit;',
    '  cursor:pointer;transition:transform .18s cubic-bezier(.2,.8,.2,1),border-color .18s,box-shadow .18s}',
    '.ix-dcard:hover{transform:translateY(-4px);border-color:var(--gold-line-hi);box-shadow:0 14px 34px rgba(0,0,0,.34)}',
    '.ix-dcard b{display:block;font-size:15px;font-weight:800;color:var(--text);letter-spacing:-.01em}',
    '.ix-dcard i{font-style:normal;position:absolute;top:15px;right:17px;font-size:21px;font-weight:800;',
    '  letter-spacing:-.03em;color:var(--dc);opacity:.85}',
    '.ix-dcard span{display:block;margin-top:7px;font-size:11.5px;line-height:1.6;color:var(--text-3);font-weight:600}',
    '.ix-dcard s{text-decoration:none;position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--dc)}',

    /* ---------- a page ---------- */
    '.ix-start{border:1px solid var(--gold-line);border-left:3px solid var(--gold-b);border-radius:14px;',
    '  background:var(--panel);padding:16px 19px;font-size:13px;color:var(--text-2);font-weight:600;line-height:1.75}',
    '.ix-start b{color:var(--text)}',
    '.ix-covernav{display:flex;align-items:baseline;gap:12px;margin:0 0 16px}',
    '.ix-covernav b{font-size:24px;font-weight:800;letter-spacing:-.022em;color:var(--text)}',
    '.ix-covernav u{text-decoration:none;font-size:10px;letter-spacing:.13em;text-transform:uppercase;',
    '  font-weight:800;color:var(--acc)}',
    '.ix-back{border:0;background:none;font:inherit;font-size:10px;letter-spacing:.14em;text-transform:uppercase;',
    '  font-weight:800;color:var(--acc);cursor:pointer;padding:0;transition:opacity .15s}',
    '.ix-back:hover{opacity:.7}',
    '.ix-cover{position:relative;overflow:hidden;border:1px solid var(--gold-line);border-radius:22px;',
    '  padding:30px 32px 28px;margin-bottom:20px;animation:ixRise .45s cubic-bezier(.2,.8,.2,1) both;',
    '  background:radial-gradient(760px 260px at 8% -50%,var(--acc-soft),transparent 72%),var(--panel)}',
    '.ix-cover s{text-decoration:none;position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--acc)}',
    '.ix-crumb{display:flex;align-items:center;gap:9px;font-size:10px;letter-spacing:.14em;text-transform:uppercase;',
    '  font-weight:800;color:var(--acc);margin-bottom:11px}',
    '.ix-crumb u{text-decoration:none;color:var(--text-3)}',
    '.ix-cover h2{font-size:31px;line-height:1.08;letter-spacing:-.028em;font-weight:800;margin:0 0 12px}',
    '.ix-lead{font-size:15px;line-height:1.72;color:var(--text-2);font-weight:600;max-width:700px;margin:0}',
    '.ix-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:1px;margin-top:22px;',
    '  background:var(--gold-line);border:1px solid var(--gold-line);border-radius:14px;overflow:hidden}',
    '.ix-fact{background:var(--panel);padding:12px 15px}',
    '.ix-fact u{display:block;text-decoration:none;font-size:9px;letter-spacing:.12em;text-transform:uppercase;',
    '  color:var(--text-3);font-weight:800;margin-bottom:5px}',
    '.ix-fact b{font-size:12.5px;font-weight:700;color:var(--text-2);line-height:1.5}',

    '.ix-modes{position:relative;display:inline-flex;gap:4px;padding:4px;border:1px solid var(--gold-line);',
    '  background:var(--panel);border-radius:999px;margin-bottom:24px}',
    '.ix-modes button{position:relative;z-index:1;border:0;background:none;font:inherit;font-size:12.5px;',
    '  font-weight:700;color:var(--text-3);padding:8px 18px;border-radius:999px;cursor:pointer;transition:color .2s}',
    '.ix-modes button:hover{color:var(--text-2)}',
    '.ix-modes button.on{color:var(--gold-ink)}',
    '.ix-slide{position:absolute;top:4px;bottom:4px;border-radius:999px;z-index:0;',
    '  background:linear-gradient(180deg,var(--gold-a),var(--gold-b));box-shadow:var(--glow-gold);',
    '  transition:left .3s cubic-bezier(.2,.8,.2,1),width .3s cubic-bezier(.2,.8,.2,1)}',

    '.ix-h{font-size:10px;letter-spacing:.16em;text-transform:uppercase;font-weight:800;color:var(--text-3);',
    '  margin:0 0 16px;display:flex;align-items:center;gap:11px}',
    '.ix-h:after{content:"";flex:1;height:1px;background:var(--gold-line)}',
    '.ix-map{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:0 0 20px}',
    '.ix-map button{width:27px;height:27px;border-radius:9px;border:1px solid var(--gold-line);background:var(--panel);',
    '  font:inherit;font-size:10.5px;font-weight:800;color:var(--text-3);cursor:pointer;',
    '  transition:color .15s,border-color .15s,transform .15s}',
    '.ix-map button:hover{color:var(--k);border-color:var(--k);transform:translateY(-2px)}',
    '.ix-map em{font-style:normal;font-size:10px;letter-spacing:.1em;text-transform:uppercase;font-weight:800;',
    '  color:var(--text-3);margin-right:5px}',

    /* the line */
    '.ix-flow{position:relative;max-width:900px}',
    '.ix-step{position:relative;padding:0 0 18px 64px}',
    '.ix-step:before{content:"";position:absolute;left:21px;top:44px;bottom:-4px;width:2px;transform-origin:top;',
    '  background:linear-gradient(180deg,var(--k),var(--gold-line));animation:ixDraw .5s ease both}',
    '.ix-step:last-child{padding-bottom:0}.ix-step:last-child:before{display:none}',
    '.ix-node{position:absolute;left:0;top:0;width:44px;height:44px;border-radius:50%;display:flex;',
    '  align-items:center;justify-content:center;font-size:14px;font-weight:800;letter-spacing:-.02em;',
    '  background:var(--bg1);border:2px solid var(--k);color:var(--k);z-index:1}',
    '.ix-step:first-child .ix-node{animation:ixPulse 2.6s ease-in-out 1.2s 3}',
    '.ix-conn{position:absolute;left:44px;top:21px;width:20px;height:2px;background:var(--k);opacity:.45}',
    '.ix-card{position:relative;overflow:hidden;border:1px solid var(--gold-line);border-radius:16px;',
    '  background:var(--panel);padding:15px 18px 16px;transition:transform .18s cubic-bezier(.2,.8,.2,1),',
    '  border-color .18s,box-shadow .18s}',
    '.ix-card:hover{transform:translateX(3px);border-color:var(--gold-line-hi);box-shadow:0 10px 26px rgba(0,0,0,.3)}',
    '.ix-card:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--k)}',
    '.ix-kind{display:inline-flex;align-items:center;gap:7px;font-size:9.5px;text-transform:uppercase;',
    '  letter-spacing:.11em;font-weight:800;color:var(--k);margin-bottom:9px}',
    '.ix-kind s{text-decoration:none;width:6px;height:6px;border-radius:50%;background:var(--k)}',
    '.ix-card .t{font-size:15.5px;font-weight:800;letter-spacing:-.015em;line-height:1.36}',
    '.ix-card .d{font-size:13px;color:var(--text-2);font-weight:600;line-height:1.72;margin-top:7px}',
    '.ix-card .d b,.ix-card .t b{color:var(--text);font-weight:800}',
    '.ix-outs{display:grid;gap:8px;margin-top:13px}',
    '.ix-out{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--gold-line);border-radius:12px;',
    '  padding:10px 13px;background:rgba(255,255,255,.022);font-size:12px;font-weight:600;color:var(--text-2);line-height:1.55}',
    '.ix-out b{color:var(--text);font-weight:800;flex:0 0 auto;max-width:46%}',
    '.ix-out i{font-style:normal;color:var(--k);font-weight:800;flex:0 0 auto}',
    '.ix-key{display:flex;gap:16px;flex-wrap:wrap;font-size:10.5px;font-weight:700;color:var(--text-3);margin:0 0 20px}',
    '.ix-key s{text-decoration:none;display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px;vertical-align:1px}',

    /* bullets */
    '.ix-bl{border:1px solid var(--gold-line);border-radius:16px;background:var(--panel);padding:16px 19px 17px;',
    '  margin-bottom:13px;max-width:860px;transition:border-color .18s}',
    '.ix-bl:hover{border-color:var(--gold-line-hi)}',
    '.ix-bl h3{font-size:11px;letter-spacing:.13em;text-transform:uppercase;font-weight:800;color:var(--acc);',
    '  margin:0 0 12px;padding-bottom:11px;border-bottom:1px solid var(--gold-line)}',
    '.ix-bl ul{margin:0;padding:0;list-style:none}',
    '.ix-bl li{position:relative;padding-left:19px;font-size:13px;color:var(--text-2);font-weight:600;',
    '  line-height:1.76;margin:9px 0}',
    '.ix-bl li:before{content:"";position:absolute;left:3px;top:10px;width:5px;height:5px;border-radius:50%;',
    '  background:var(--acc);opacity:.8}',
    '.ix-bl li b{color:var(--text);font-weight:800}',
    '.ix-sub{margin:8px 0 3px;padding:0;list-style:none}',
    '.ix-sub li{position:relative;padding-left:16px;font-size:12px;color:var(--text-3);font-weight:600;',
    '  line-height:1.68;margin:6px 0}',
    '.ix-sub li:before{content:"";position:absolute;left:2px;top:11px;width:7px;height:1.5px;border-radius:1px;',
    '  background:var(--text-3);opacity:.7}',
    '.ix-sub li b{color:var(--text-2);font-weight:800}',
    '.ix-dl{display:grid;grid-template-columns:216px minmax(0,1fr);gap:1px;background:var(--gold-line);',
    '  border:1px solid var(--gold-line);border-radius:16px;overflow:hidden;margin-bottom:13px;max-width:900px}',
    '.ix-dl>div{background:var(--panel);padding:11px 16px}',
    '.ix-dl .k{font-size:12px;font-weight:800;color:var(--acc);line-height:1.5}',
    '.ix-dl .v{font-size:12.5px;font-weight:600;color:var(--text-2);line-height:1.7}',
    '.ix-dl .v b{color:var(--text);font-weight:800}',
    '@media(max-width:620px){.ix-dl{grid-template-columns:1fr}}',
    '.ix-two{display:grid;grid-template-columns:1.02fr .98fr;gap:30px;align-items:start}',
    '.ix-two .ix-flow,.ix-two .ix-bl{max-width:none}',

    /* motion + small screens */
    '.rv{opacity:0;transform:translateY(16px)}',
    '.rv.in{opacity:1;transform:none;transition:opacity .55s cubic-bezier(.2,.8,.2,1),transform .55s cubic-bezier(.2,.8,.2,1)}',
    '.ix-note{border:1px solid var(--gold-line);border-left:3px solid var(--gold-b);border-radius:14px;',
    '  background:var(--panel-2);padding:14px 17px;font-size:12.5px;color:var(--text-2);font-weight:600;',
    '  line-height:1.7;margin-top:30px}.ix-note b{color:var(--text)}',
    '@media(max-width:1080px){',
    '  .ix{grid-template-columns:1fr;gap:16px}',
    '  .ix-rail{position:static;max-height:none;overflow:visible}',
    '  .ix-two{grid-template-columns:1fr;gap:12px}',
    '  .ix-hero h1{font-size:30px}.ix-cover h2{font-size:24px}.ix-hero{padding:26px 22px 24px}',
    '  .ix-cover{padding:22px 20px 20px}}'
  ].join(''));

  /* ------------------------------------------------------------------ helpers */
  var HUE = { blue: 'var(--blue)', gold: 'var(--gold-b)', warn: 'var(--warn)', ok: 'var(--ok)', bad: 'var(--bad)' };
  var SOFT = { blue: 'rgba(61,155,240,.12)', gold: 'rgba(233,169,60,.12)', warn: 'rgba(255,159,67,.12)',
               ok: 'rgba(63,207,142,.12)', bad: 'rgba(240,96,90,.12)' };
  var KIND = {
    start:  ['it starts here',         'var(--text-3)'],
    person: ['somebody does it',       'var(--blue)'],
    auto:   ['the system does it',     'var(--ok)'],
    check:  ['a question',             'var(--gold-a)'],
    stop:   ['a rule nothing crosses', 'var(--bad)']
  };
  var MODES = [['flow', 'Workflow'], ['bullets', 'Bullet points'], ['both', 'Both']];

  function ixOf(k) { for (var i = 0; i < SECTIONS.length; i++) { if (SECTIONS[i].key === k) { return SECTIONS[i]; } } return null; }
  function ixDept(k) { for (var i = 0; i < DEPTS.length; i++) { if (DEPTS[i].keys.indexOf(k) >= 0) { return DEPTS[i]; } } return null; }
  function ixLive(d) { var o = [], i; for (i = 0; i < d.keys.length; i++) { if (ixOf(d.keys[i])) { o.push(d.keys[i]); } } return o; }
  function ixPlain(s) { return String(s || '').replace(/<[^>]+>/g, ''); }
  function ixText(sec) {
    var t = [sec.label, sec.what, sec.who, sec.source], i, j;
    for (i = 0; i < sec.flow.length; i++) { t.push(sec.flow[i].t, sec.flow[i].d); }
    for (i = 0; i < sec.bullets.length; i++) {
      t.push(sec.bullets[i].h);
      for (j = 0; j < sec.bullets[i].items.length; j++) {
        var it = sec.bullets[i].items[j];
        if (typeof it === 'string') { t.push(it); }
        else { t.push(it.t); if (it.sub) { t = t.concat(it.sub); } }
      }
    }
    for (i = 0; sec.detail && i < sec.detail.length; i++) {
      t.push(sec.detail[i].h);
      if (sec.detail[i].rows) {
        for (j = 0; j < sec.detail[i].rows.length; j++) { t.push(sec.detail[i].rows[j][0], sec.detail[i].rows[j][1]); }
      }
      if (sec.detail[i].items) { t = t.concat(sec.detail[i].items); }
    }
    return ixPlain(t.join(' \u00b7 '));
  }
  function ixSnip(sec, q) {
    var t = ixText(sec), i = t.toLowerCase().indexOf(q);
    if (i < 0) { return ''; }
    var a = Math.max(0, i - 30);
    return (a ? '\u2026' : '') + esc(t.slice(a, i)) + '<em>' + esc(t.slice(i, i + q.length)) + '</em>' +
      esc(t.slice(i + q.length, i + q.length + 60)) + '\u2026';
  }
  function ixHits(q) {
    var out = [], i;
    for (i = 0; i < SECTIONS.length; i++) {
      if (ixText(SECTIONS[i]).toLowerCase().indexOf(q) >= 0) { out.push(SECTIONS[i]); }
    }
    return out;
  }

  /* ------------------------------------------------------------------ pieces */
  function ixFlow(sec) {
    var h = '<div class="ix-h">The workflow</div><div class="ix-key">', k, i, j;
    for (k in KIND) { if (KIND.hasOwnProperty(k) && k !== 'start') {
      h += '<span><s style="background:' + KIND[k][1] + '"></s>' + KIND[k][0] + '</span>';
    } }
    h += '</div><div class="ix-map"><em>Jump</em>';
    for (i = 0; i < sec.flow.length; i++) {
      h += '<button data-j="' + i + '" style="--k:' + (KIND[sec.flow[i].k] || KIND.auto)[1] + '">' + (i + 1) + '</button>';
    }
    h += '</div><div class="ix-flow">';
    for (i = 0; i < sec.flow.length; i++) {
      var s = sec.flow[i], kk = KIND[s.k || 'auto'] || KIND.auto;
      h += '<div class="ix-step rv" id="ixS' + i + '" style="--k:' + kk[1] + ';transition-delay:' + (i * 0.03).toFixed(2) + 's">' +
        '<div class="ix-node">' + (i + 1) + '</div><span class="ix-conn"></span><div class="ix-card">' +
        '<span class="ix-kind"><s></s>' + kk[0] + '</span>' +
        '<div class="t">' + s.t + '</div>' + (s.d ? '<div class="d">' + s.d + '</div>' : '');
      if (s.outs && s.outs.length) {
        h += '<div class="ix-outs">';
        for (j = 0; j < s.outs.length; j++) {
          h += '<div class="ix-out"><b>' + s.outs[j].a + '</b><i>\u2192</i><span>' + s.outs[j].b + '</span></div>';
        }
        h += '</div>';
      }
      h += '</div></div>';
    }
    return h + '</div>';
  }

  function ixBullets(sec) {
    var h = '<div class="ix-h">In short</div>', i, j;
    for (i = 0; i < sec.bullets.length; i++) {
      var b = sec.bullets[i];
      h += '<div class="ix-bl rv" style="transition-delay:' + (i * 0.05).toFixed(2) + 's"><h3>' + b.h + '</h3><ul>';
      for (j = 0; j < b.items.length; j++) {
        var it = b.items[j];
        if (typeof it === 'string') { h += '<li>' + it + '</li>'; continue; }
        h += '<li>' + it.t;
        if (it.sub && it.sub.length) {
          h += '<ul class="ix-sub">';
          for (var z = 0; z < it.sub.length; z++) { h += '<li>' + it.sub[z] + '</li>'; }
          h += '</ul>';
        }
        h += '</li>';
      }
      h += '</ul></div>';
    }
    return h;
  }

  function ixDetail(sec) {
    if (!sec.detail || !sec.detail.length) { return ''; }
    var h = '<div class="ix-h">The detail</div>', i, j, b;
    for (i = 0; i < sec.detail.length; i++) {
      b = sec.detail[i];
      if (b.rows && b.rows.length) {
        h += '<div class="ix-bl rv" style="padding:16px 19px 6px"><h3>' + b.h + '</h3><div class="ix-dl">';
        for (j = 0; j < b.rows.length; j++) {
          h += '<div class="k">' + b.rows[j][0] + '</div><div class="v">' + b.rows[j][1] + '</div>';
        }
        h += '</div></div>';
      } else if (b.items && b.items.length) {
        h += '<div class="ix-bl rv"><h3>' + b.h + '</h3><ul>';
        for (j = 0; j < b.items.length; j++) { h += '<li>' + b.items[j] + '</li>'; }
        h += '</ul></div>';
      }
    }
    return h;
  }

  function ixLanding() {
    var n = SECTIONS.length, steps = 0, i, d, keys, names;
    for (i = 0; i < SECTIONS.length; i++) { steps += SECTIONS[i].flow.length; }
    var h = '<div class="ix-hero"><h1>All <em>instructions</em></h1>' +
      '<p>Every rule the portal actually runs, page by page \u2014 drawn as a workflow you can follow, and ' +
      'written out as bullet points you can check in a second. Nothing here is how it ought to work: each ' +
      'entry was read off the running system and carries the day it was last checked.</p>' +
      '<div class="ix-stats">' +
      '<div class="ix-stat"><b>' + n + '</b><span>pages documented</span></div>' +
      '<div class="ix-stat"><b>' + steps + '</b><span>steps drawn</span></div>' +
      '<div class="ix-stat"><b>' + DEPTS.length + '</b><span>departments</span></div>' +
      '<div class="ix-stat"><b>21 Dec 2026</b><span>last checked</span></div></div></div>';
    h += '<div class="ix-start rv"><b>Press a department on the left.</b> Its pages open underneath it, ' +
      'and as boxes here \u2014 press one and the whole of that page\u2019s rules open below: what it does, who may ' +
      'open it, the workflow station by station, the rules in short, and the detail sheet with every figure, ' +
      'timing and exact word it runs on. Or search, and every rule on every page is read at once.</div>';
    return h;
  }

  function ixDeptView(d) {
    var keys = ixLive(d), h, i, sec;
    h = '<div class="ix-covernav rv"><b>' + esc(d.name) + '</b><u>' + keys.length +
      (keys.length === 1 ? ' page' : ' pages') + '</u></div><div class="ix-cards">';
    for (i = 0; i < keys.length; i++) {
      sec = ixOf(keys[i]);
      h += '<button class="ix-dcard rv" data-k="' + sec.key + '" style="--dc:' + HUE[d.hue] + ';--dsoft:' + SOFT[d.hue] +
        ';transition-delay:' + (i * 0.03).toFixed(2) + 's"><s></s><i>' + sec.flow.length + '</i><b>' + esc(sec.label) +
        '</b><span>' + ixPlain(sec.what).slice(0, 118) + (ixPlain(sec.what).length > 118 ? '\u2026' : '') + '</span></button>';
    }
    return h + '</div>';
  }

  function ixPage(sec) {
    var d = ixDept(sec.key), keys = d ? ixLive(d) : [], at = keys.indexOf(sec.key) + 1, i;
    var h = '<div class="ix-cover"><s></s><div class="ix-crumb">' +
      (d ? '<button class="ix-back" data-back="1">\u2039 ' + esc(d.name) + '</button>' : 'The portal') +
      (at ? '<u>page ' + at + ' of ' + keys.length + '</u>' : '') + '</div>' +
      '<h2>' + esc(sec.label) + '</h2><p class="ix-lead">' + sec.what + '</p>' +
      '<div class="ix-facts">' +
        '<div class="ix-fact"><u>Who opens it</u><b>' + sec.who + '</b></div>' +
        '<div class="ix-fact"><u>Where its figures come from</u><b>' + sec.source + '</b></div>' +
        '<div class="ix-fact"><u>Last checked</u><b>' + esc(sec.checked) + '</b></div>' +
      '</div></div>';
    h += '<div class="ix-modes" id="ixModes"><span class="ix-slide" id="ixSlide"></span>';
    for (i = 0; i < MODES.length; i++) {
      h += '<button data-m="' + MODES[i][0] + '"' + (IX.mode === MODES[i][0] ? ' class="on"' : '') + '>' + MODES[i][1] + '</button>';
    }
    h += '</div>';
    if (IX.mode === 'flow') { h += ixFlow(sec) + ixDetail(sec); }
    else if (IX.mode === 'bullets') { h += ixBullets(sec) + ixDetail(sec); }
    else { h += '<div class="ix-two"><div>' + ixFlow(sec) + '</div><div>' + ixBullets(sec) + ixDetail(sec) + '</div></div>'; }
    return h;
  }

  function ixResults(q) {
    var hits = ixHits(q), h, i;
    h = '<div class="ix-h">' + hits.length + (hits.length === 1 ? ' page mentions' : ' pages mention') + ' \u201c' + esc(q) + '\u201d</div>';
    if (!hits.length) {
      return h + '<div class="ix-note">Nothing matches that. Try a shorter word \u2014 the search reads every ' +
        'rule on every page, so \u201cbrake\u201d finds more than \u201cthe \u00a32 brake rule\u201d.</div>';
    }
    h += '<div class="ix-cards">';
    for (i = 0; i < hits.length; i++) {
      var d = ixDept(hits[i].key);
      h += '<button class="ix-dcard rv" data-k="' + hits[i].key + '" style="--dc:' + (d ? HUE[d.hue] : 'var(--gold-b)') +
        ';--dsoft:' + (d ? SOFT[d.hue] : 'rgba(233,169,60,.12)') + ';transition-delay:' + (i * 0.03).toFixed(2) + 's">' +
        '<s></s><b>' + esc(hits[i].label) + '</b><span>' + ixSnip(hits[i], q) + '</span></button>';
    }
    return h + '</div>';
  }

  /* ------------------------------------------------------------------ painting */
  function ixRail() {
    var nav = document.getElementById('ixNav');
    if (!nav) { return; }
    var q = IX.q.trim().toLowerCase(), h = '', i, j, d, keys, sec;
    if (q) {
      var hits = ixHits(q);
      if (!hits.length) { nav.innerHTML = '<div class="ix-none">No rule matches that.</div>'; return; }
      for (i = 0; i < hits.length; i++) {
        h += '<button class="ix-res" data-k="' + hits[i].key + '"><u>' + esc(hits[i].label) + '</u>' +
          '<span>' + ixSnip(hits[i], q) + '</span></button>';
      }
      nav.innerHTML = h;
      return;
    }
    for (i = 0; i < DEPTS.length; i++) {
      d = DEPTS[i]; keys = ixLive(d);
      var open = (IX.dept === d.name);
      h += '<button class="ix-dept' + (open ? ' open' : '') + '" data-d="' + esc(d.name) + '" style="--dc:' + HUE[d.hue] + '">' +
        '<s></s>' + esc(d.name) + '<i>' + keys.length + '</i></button>';
      if (open) {
        h += '<div class="ix-pages">';
        for (j = 0; j < keys.length; j++) {
          sec = ixOf(keys[j]);
          h += '<button class="ix-page' + (IX.sec === sec.key ? ' on' : '') + '" data-k="' + sec.key + '">' +
            esc(sec.label) + '</button>';
        }
        h += '</div>';
      }
    }
    nav.innerHTML = h;
  }

  function ixSlide() {
    var wrap = document.getElementById('ixModes'), sl = document.getElementById('ixSlide');
    if (!wrap || !sl) { return; }
    var on = wrap.querySelector('button.on');
    if (!on) { sl.style.width = '0'; return; }
    sl.style.left = on.offsetLeft + 'px';
    sl.style.width = on.offsetWidth + 'px';
  }

  function ixReveal(root) {
    var els = root.querySelectorAll('.rv'), i;
    function showAll() { for (i = 0; i < els.length; i++) { els[i].className += ' in'; } }
    if (!window.IntersectionObserver) { showAll(); return; }
    var io = new IntersectionObserver(function (es) {
      for (var n = 0; n < es.length; n++) {
        if (es[n].isIntersecting) { es[n].target.classList.add('in'); io.unobserve(es[n].target); }
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    for (i = 0; i < els.length; i++) { io.observe(els[i]); }
    /* a container the observer cannot see must never leave the page blank */
    setTimeout(function () {
      var left = root.querySelectorAll('.rv:not(.in)');
      for (var n = 0; n < left.length; n++) { left[n].classList.add('in'); }
    }, 1400);
  }

  function ixMain() {
    var m = document.getElementById('ixMain'), root = document.getElementById('ixRoot');
    if (!m) { return; }
    var q = IX.q.trim().toLowerCase(), sec = IX.sec ? ixOf(IX.sec) : null, d = sec ? ixDept(sec.key) : null;
    if (root) { root.className = 'ix' + (d ? ' d-' + d.hue : ''); }
    if (sec) { m.innerHTML = ixPage(sec); ixSlide(); }
    else if (q) { m.innerHTML = ixResults(q); }
    else if (IX.dept) {
      var dv = null;
      for (var z = 0; z < DEPTS.length; z++) { if (DEPTS[z].name === IX.dept) { dv = DEPTS[z]; } }
      if (root && dv) { root.className = 'ix d-' + dv.hue; }
      m.innerHTML = dv ? ixDeptView(dv) : ixLanding();
    }
    else { m.innerHTML = ixLanding(); }
    ixReveal(m);
  }

  function ixAll() { ixRail(); ixMain(); }

  VIEWS.instructions = {
    label: 'All instructions',
    order: 49,
    roles: '*',
    icon: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M9 7.5h7M9 11h7M9 14.5h4"/>',
    render: function () {
      return '<div class="ix" id="ixRoot">' +
        '<aside class="ix-rail enter d1">' +
          '<div class="ix-brand">The index<s></s>' + SECTIONS.length + '</div>' +
          '<input class="ix-find" id="ixFind" type="search" placeholder="Search every rule\u2026">' +
          '<nav id="ixNav"></nav>' +
          '<div class="ix-note" style="margin-top:22px;font-size:11.5px;line-height:1.65"><b>Always current.</b> ' +
          'When a rule, a timing or a page changes, its entry here changes in the same commit \u2014 a rule that ' +
          'runs and is not written here is a rule nobody can follow.</div>' +
        '</aside>' +
        '<main class="ix-main enter d2" id="ixMain"></main>' +
      '</div>';
    },
    init: function () {
      var root = document.getElementById('ixRoot');
      if (!root) { return; }
      root.addEventListener('click', function (e) {
        var t = e.target, el = null, a;
        while (t && t !== root) {
          if (t.getAttribute) {
            a = t.getAttribute('data-d') || t.getAttribute('data-k') || t.getAttribute('data-m') ||
                t.getAttribute('data-j') || t.getAttribute('data-back');
            if (a !== null && a !== undefined && a !== '') { el = t; break; }
          }
          t = t.parentNode;
        }
        if (!el) { return; }
        var d = el.getAttribute('data-d'), k = el.getAttribute('data-k'),
            m = el.getAttribute('data-m'), j = el.getAttribute('data-j');
        if (el.getAttribute('data-back')) { IX.sec = ''; ixAll(); return; }
        if (j !== null) {
          var st = document.getElementById('ixS' + j);
          if (st) { st.classList.add('in'); st.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
          return;
        }
        if (d) { IX.dept = d; IX.sec = ''; IX.q = '';
                 var f = document.getElementById('ixFind'); if (f) { f.value = ''; } }
        if (k) { IX.sec = k; var dd = ixDept(k); if (dd) { IX.dept = dd.name; } if (!IX.mode) { IX.mode = 'flow'; } }
        if (m) { IX.mode = m; }
        ixAll();
        if (k || m) {
          var mn = document.getElementById('ixMain');
          if (mn && k && mn.scrollIntoView) { mn.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        }
      });
      var find = document.getElementById('ixFind');
      if (find) {
        find.addEventListener('input', function () {
          IX.q = this.value || '';
          if (IX.q.trim()) { IX.sec = ''; IX.dept = ''; }
          ixAll();
        });
      }
      window.addEventListener('resize', ixSlide);
      ixAll();
    }
  };

})();

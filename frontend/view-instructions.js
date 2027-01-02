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
 * No engine call: the rules are written here, so the page opens instantly and still works when a feed is
 * down. The "Rebuild the system" chapters are read from blueprint/blueprint.json, which the build writes. Each entry carries the date it was last checked against the code.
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
    { name: 'Management',       hue: 'gold',  keys: ['mgmtDesk', 'deptBoard', 'businessOne', 'overview', 'dashboard', 'accountReport', 'accountHealth', 'vatBreakdown', 'itemRisk', 'priceDesk', 'profitAds', 'soldRoas', 'mktDesk', 'supplierDesk', 'aliConnect', 'alibabaConnect', 'productSourcing', 'pageUpdates', 'truthCheck', 'staffAdmin', 'staffPerformance', 'alerts', 'adtoolListingRevisions'] },
    { name: 'Advertising',      hue: 'warn',  keys: ['adtoolOverview', 'adsOverview1', 'adsCentre', 'ppc', 'adSignals', 'adtoolStopped', 'adtoolPeak', 'marketing', 'trafficAccounts', 'traffic', 'liveSplit', 'cpc', 'potentialCpc'] },
    { name: 'Orders',           hue: 'ok',    keys: ['orderProcessing', 'ordersBoard', 'tracking', 'orders', 'replacements', 'sourcing'] },
    { name: 'Listings',         hue: 'blue',  keys: ['activeListings', 'goLive', 'listDesk', 'listStudio', 'listingCorrections', 'revisionDesk', 'listingDecisions', 'listing', 'listingArchive', 'pipeline', 'calculator'] },
    { name: 'Hunting',          hue: 'gold',  keys: ['huntQueue', 'huntDesk', 'localHunt', 'hunting', 'approvedArchive', 'huntRevisions', 'huntRecords', 'ideaBox'] },
    { name: 'Customer service', hue: 'bad',   keys: ['csShadow', 'csDesk', 'csSignals', 'csReplyDesk', 'csDefenseDesk', 'csRecoveryDesk', 'returns', 'refunds', 'inbox', 'feedback'] },
    { name: 'Library',          hue: 'blue',  keys: ['instructions', 'tools', 'rules'] },
    { name: 'Extras',           hue: 'gold',  keys: ['overviewExtras'] },
    { name: 'Behind it all',    hue: 'warn',  keys: ['clock'] },
    { name: 'Rebuild the system', hue: 'ok', keys: ['rbRead', 'rbDb', 'rbClock', 'rbActions', 'rbGoogle', 'rbSheets', 'rbPages', 'rbSettings'] }
  ];

  /* ------------------------------------------------------------------ the content
     Every entry: what the page is, who opens it, where its numbers come from, the flow a person
     and the system walk through, and the same thing as bullets. `checked` is the day the entry was
     last read against the code — move it when you change the entry. */
  var SECTIONS = [

    { key: 'home', label: 'Home', checked: '22 Dec 2026',
      detail: [
        { h: 'What feeds it, and what it feeds', rows: [
          ['Your role and shift', 'Set on <b>Staff &amp; accounts</b> by Management \u2014 that single setting decides every page you can open.'],
          ['Your tasks', 'Are <b>not</b> on this page. They are on <b>My tasks</b> and on your department\u2019s own task board.'],
          ['The idea you send', 'Goes to Management as a notification and into the general ideas list. It does <b>not</b> reach the <b>Idea box</b> page: product ideas for hunters must be entered there.'],
          ['The version check', 'Every 4 minutes against the build stamp; a reload is deferred while you are typing.'] ] },
        { h: 'If something looks wrong', items: [
          'A page you expect is missing \u2192 your <b>role</b> is what decides it; ask Management to grant it on Staff &amp; accounts.',
          'Work you finished is still listed \u2192 either it was not submitted, or it is submitted and still <b>waiting for approval</b>. No task closes until it is approved.',
          'Your typing vanished \u2192 it did not: reload and read the toast, which says how many fields were restored.'] },
        { h: 'What is actually on it', rows: [
          ['For Management and the Ops Head', 'Three tiles (Yesterday, Late right now, Customer Service needs our reply) and Team today: attendance and the 4-hourly reports.'],
          ['Your timetable', 'The shift Management set for you \u2014 it is also what the attendance log is measured against.'],
          ['Today\u2019s agenda', 'What the company is doing today, written by Management.'],
          ['The idea box', 'Goes to Management as a notification.'] ] },
        { h: 'Things people get caught by', items: [
          'Management does not land here \u2014 they and the Ops Head land on the live <b>Business overview</b>. Listers, hunters, order processors, the Advertising Manager and CS each land on their own department\u2019s task board. Only other roles, such as a Team Lead, land on Home.',
          'A page missing from your sidebar is <b>not blocked</b> \u2014 hidden and blocked have never been the same thing; a direct link still opens it if your role may see it.',
          'Everything you type anywhere in the portal is saved as you type and poured back after a reload; a toast tells you how many fields were restored.',
          'A new build never reloads your tab while you were typing in the last <b>10 minutes</b>.'] }
      ],
      what: 'Your own desk: your timetable, today\u2019s agenda and the idea box. Your tasks are on My tasks.',
      who: 'Everyone', source: 'Your timetable and the day\u2019s agenda',
      flow: [
        { k: 'start', t: 'You sign in with the company Google account', d: 'New people land on a registration card instead. Management approves them before anything opens.' },
        { k: 'auto', t: 'The portal works out your screens', d: 'Your role\u2019s own pages, plus anything Management granted you on top. You never see a page your role may not open.' },
        { k: 'person', t: 'You read your timetable and the agenda', d: 'Both are set by Management. Then open My tasks for the work itself.' },
        { k: 'person', t: 'An idea goes straight to Management', d: 'The idea box on this page reaches Management as a notification. Product ideas for the hunters belong on the Idea box page.' },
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

    { key: 'tasks', label: 'My tasks', checked: '22 Dec 2026',
      detail: [
        { h: 'Judging a pile of tasks', rows: [
          ['When is it due', 'The list is sorted by <b>deadline</b>, soonest first, on Pakistan time.'],
          ['Is it a rule or a person', 'A rule-raised task repeats until its cause is fixed; a person-assigned one does not.'],
          ['Is it blocked', 'Hand it back with the reason rather than holding it \u2014 a held task is invisible to everybody else.'],
          ['Does it have a twin', 'Your My tasks and your department board show the SAME job. Submitting it once is enough, and it clears from both when it is <b>approved</b>.'] ] },
        { h: 'Where a task can come from', items: [
          'A person assigns it \u2014 Management, a Team Lead, or a desk hand-off.',
          '<b>A rule raises it</b>: a new listing that needs its campaign set, a 7-day revision once the Advertising Manager has decided it, a hunt sent back. An unprocessed order or a missing supplier link rings as a <b>letter</b>, not a task, and the 72-hour revision is retired.',
          'An approval becomes a task the moment it is granted \u2014 nobody has to pass it on by hand.'] },
        { h: 'The chasing rules', rows: [
          ['Unprocessed order', 'Past <b>one UK working day</b> the Order Processors and the Ops Head are letter-ed, and it re-rings as the pile grows.'],
          ['When it stays silent', 'Until the data has landed at least once \u2014 so a feed that never ran cannot raise a false alarm.'],
          ['Returning a submission', 'Needs a written reason and puts the task back to Working. <b>Management or the Ops Head can end, withdraw or delete any task</b>; each one is written in the activity log.'] ] },
        { h: 'Before you decide', items: [
          'A submission nobody has decided for <b>12 hours</b> is escalated to Management, once per task.'] }
      ],
      what: 'Every job that has been given to you, from every department, in one list.',
      who: 'Everyone', source: 'The task store in the Engine, mirrored from the work sheets',
      flow: [
        { k: 'auto', t: 'A task is created', d: 'Either a person assigns it, or a rule raises it \u2014 a new listing that needs its campaign set, a 7-day revision the Advertising Manager decided, a hunt sent back.' },
        { k: 'auto', t: 'It lands on the right desk', d: 'Each department has its own task board as the first page of that department, and the task also appears here, on yours.' },
        { k: 'person', t: 'You open it and do the work', d: 'The task carries the listing, the order or the case it is about, so you do not have to go looking.' },
        { k: 'person', t: 'You submit it, and it waits for approval', d: 'The person who assigned it, or Management, approves it or returns it with a written reason. Nothing closes by itself.' },
        { k: 'check', t: 'Is it still sitting there?', d: 'Rules re-ring as a pile grows.',
          outs: [ { a: 'Order unprocessed past 1 working day', b: 'letters the Order Processors and Ops Head' }, { a: 'An eBay account with no order for over an hour, 10:00\u201323:00 UK', b: 'letters Management' } ] }
      ],
      bullets: [
        { h: 'How tasks appear', items: [
          'People assign them, and <b>rules raise them by themselves</b>: a new listing\u2019s campaign, a decided 7-day revision, a hunt sent back. Unprocessed orders and missing supplier links come as letters.',
          'Every department\u2019s own task board is the <b>first page of that department</b> \u2014 the same tasks, grouped by who owns them.' ] },
        { h: 'Chasing', items: [
          '<b>processWatch</b> runs at half past every hour: any order unprocessed past <b>one UK working day</b> letters the Order Processors and the Ops Head, and re-rings as the pile grows.',
          'It stays silent until the data has landed at least once, so it can never cry wolf about a feed that has not run.' ] }
      ] },

    { key: 'trafficAccounts', label: 'Accounts traffic page', checked: '2 Jan 2027',
      detail: [
        { h: 'The boxes at the top', rows: [
          ['Days', 'Finished days only, ending yesterday. Today shows the day so far once eBay has begun counting it, set against the other day up to the same time.'],
          ['Compare with', 'The days just before, or as many days beginning on the same date a month before.'],
          ['Accounts', 'One box or a name in the accounts table turns the whole page to that account.'] ] },
        { h: 'Why the sales changed', items: [
          'Items sold = times seen \u00d7 opened of every 100 seen \u00d7 bought of every 100 opened. The change is shared out over these three, and the three always add up to the whole change.',
          'The gold cell in the accounts table is the step that moved that account the most.'] },
        { h: 'The five groups of listings', rows: [
          ['Stock running out', 'Stock is no more than it sold in 7 days, and it sold 3 or more.'],
          ['Lost its place', 'Seen under half as often a day as in the 23 days before, from at least 400 a day.'],
          ['Seen, not opened', 'Seen 9,000 times or more in 30 days and opened half as often as usual for its account, or less.'],
          ['Opened, not bought', 'Visitors enough for 4 sales at its account\u2019s usual rate, and a third of that or less was sold.'],
          ['Sells when opened', '6 sales or more at twice its account\u2019s usual rate, and seen under 9,000 times.'] ] },
        { h: 'Not shown on purpose', items: [
          'No profit, cost or ad money stands on this page, because four roles open it. Ads appear only as a count of clicks.'] }
      ],
      what: 'How often each account was seen, opened and bought from, why the sales changed, and which listings need work.',
      who: 'Management, Ops Head, Team Lead, Advertising Manager', source: 'eBay\u2019s Traffic Report (days, and the listings of its 7 and 30 day report), the orders for sales by hour, and the advertising Engine for ad clicks',
      flow: [
        { k: 'auto', t: 'The red and green day graph stands at the top', d: 'Times seen and times opened for each day, with the days compared in a closed box below it.' },
        { k: 'person', t: 'You press the days and the account', d: 'Everything from day figures moves with it. The listings use eBay\u2019s own 7 and 30 days and do not.' },
        { k: 'person', t: 'You press a group, then a listing', d: 'Its figures stand beside the usual of its account, with one suggestion outlined in gold.' },
        { k: 'person', t: 'You press a choice', d: '<b>It is saved with your name and nothing else: nothing on eBay changes.</b> Press it again to take it off.' },
        { k: 'auto', t: 'The choice is measured', d: 'Items sold in the 7 days before against up to 7 days after.' }
      ],
      bullets: [
        { h: 'Reading it', items: [
          'Gold went down or needs a decision. Red is used only in the day graph, for times seen.',
          'Seen and opened by hour are the portal\u2019s own estimate. Sold by hour is exact.',
          'The page before this one is kept as <b>Old traffic page</b>, unchanged.' ] }
      ] },

    { key: 'traffic', label: 'Old traffic page', checked: '22 Dec 2026',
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
          ['Every 5 minutes a turn is offered', 'eBay allows about <b>100</b> of these reads a day for all accounts together, so each account is really read only every couple of hours. Look at the time stamp before you judge today.'],
          ['Its slot', 'It runs at :04, :09, :14\u2026, after the parcel-tracking read and before the page warm-up.'],
          ['Every hour at :20', 'The quota is worked out from what eBay itself states, and the accounts are spread across the ticks.'],
          ['Once a day, about 08:00 UK', 'The per-listing table (7 and 30 days) is refreshed. Closed days are corrected by the live sampler itself, which re-reads the last 90 days each time.'] ] },
        { h: 'Reading the numbers honestly', items: [
          '<b>Impressions</b> = how often a listing was put in front of a buyer. <b>Views</b> = how often somebody opened it. Views \u00f7 impressions is the click-through.',
          'Today is <b>never</b> a finished figure \u2014 it is drawn faded with a dashed edge, and must not be set against a closed day.',
          'A rise in eBay\u2019s stated quota speeds this page up on its own, because the cadence is read from the quota rather than hard-coded.',
          'Nothing on this page is ever sent to eBay.'] }
      ],
      what: 'eBay\u2019s own traffic figures for each account: how often we were shown, how often we were clicked, and how much of that turned into a sale.',
      who: 'Management, Ops Head, Team Lead, Advertising Manager', source: 'eBay Analytics API \u2014 the Traffic Report',
      flow: [
        { k: 'auto', t: 'Every 5 minutes: a turn for the live sampler', d: 'trafficNow reads eBay\u2019s running daily total and the last 90 days. eBay\u2019s daily allowance decides how many turns are used, so one account is read about every couple of hours.' },
        { k: 'auto', t: 'Every hour at :20: the quota is worked out', d: 'How many reads each account may take is decided from the quota eBay itself states, and the accounts are spread across the ticks \u2014 so a tick is one or two calls, not eight.' },
        { k: 'auto', t: 'Once a day, about 08:00 UK: the per-listing table', d: 'trafficSync reads each account\u2019s listings for the last 7 and the last 30 days, the top 300 by impressions.' },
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

    { key: 'businessOne', label: 'Business overview', checked: '2 Jan 2027',
      detail: [
        { h: 'The parts, in order', items: [
          '<b>1. Orders and dispatch clock</b>, above everything: orders that came, bought, left, older ones not bought, late to send, for each account. Read every minute.',
          '<b>2 to 11</b> lead to a decision: what was kept \u00b7 what needs a decision \u00b7 where every \u00a3100 sold went \u00b7 why sales moved \u00b7 the line a day must cross \u00b7 today against a usual day \u00b7 your money \u00b7 the accounts side by side \u00b7 was it a normal day \u00b7 products that made it and lost it.',
          '<b>12 to 24</b> hold every other figure of the page before it: below cost and double campaigns \u00b7 sales and orders \u00b7 right now \u00b7 organic against promoted \u00b7 this month \u00b7 all together and day by day \u00b7 ratings \u00b7 funds and VAT \u00b7 today and yesterday \u00b7 advertising \u00b7 returns, refunds and cases \u00b7 account health \u00b7 account KPIs.'] },
        { h: 'The boxes', rows: [
          ['Days', 'Today, yesterday, 3 to 7, 14, 30, or your own two dates. A box of days ends yesterday, because today is not over. Compared with as many days just before.'],
          ['All together or day by day', 'Day by day opens the clock, the collective figures and the advertising by day.'],
          ['Accounts', 'One box, or a name in part 9, turns the whole page to that account.'] ] },
        { h: 'How the figures are made', rows: [
          ['Kept', 'From the day books: sold, less eBay fees, product cost, ads with their VAT, VAT and refunds. A day whose book is not filled uses that account\u2019s own last 14 days, and the page says how much is estimated.'],
          ['Sold', 'The larger of the day book and the orders on record, cancelled orders left out.'],
          ['Bought', 'The AliExpress cost <b>and</b> the AliExpress order number are both on the order.'],
          ['Organic and promoted', 'Promoted is what eBay credits to each kind of ad, never more than the day\u2019s sales. Organic is the rest.'],
          ['The line a day must cross', 'The day\u2019s ad cost divided by what is left of each pound after fees, products, VAT and refunds over 30 days.'],
          ['Normal range', 'The 30-day average plus and minus 2.66 times the usual change from one day to the next. Eight days or more in a row on one side also count as a real change.'],
          ['Two campaigns', 'A live listing in two or more running campaigns for over 90 minutes, the same proof the alert asks for. Younger ones stand apart, because a campaign being replaced shows in two for a short while. The newest word stands: eBay’s last reading, or the portal’s own switch since then. A listing that runs in both only in its set hours stays in the count and is marked as off now.'],
          ['No ad running', 'A live listing with no click ad and no pay-per-sale ad running, each with its reason: its click ad is paused (with the day and reason if a rule stopped it), its campaign is paused, it waits on the New item approval page, or it is in no campaign. Left out of the count: off on purpose (out of stock, on the do-not-advertise list, disapproved, paused by a person in the portal), and held by the rules for now (outside its set hours, stopped for today, waiting for its revision or its first campaign). A listing last read between 00:01 and 07:05, while every click ad sleeps, proves nothing: it is read again, not counted.'],
          ['Refunds', 'They come off the day of the sale, so the newest days show few. What was paid back to buyers inside the chosen days is said beside them.'],
          ['\u00a31 of ads', 'Two figures, each with its name: sales from ads, and all sales.'] ] },
        { h: 'How each decision line is checked (2 January 2027)', rows: [
          ['Cases', 'Every case that asks something of us, and every one eBay holds, is read again from eBay itself when the page reads (every 4 minutes at most, up to 30 cases, reading only). The line says the time it was checked, or that eBay did not answer.'],
          ['With eBay', 'A claim eBay has taken over and not decided has nothing for us to answer and no date of ours. It stands in the closed box under the list, never as past its date.'],
          ['Returned parcels', 'The parcel is back and eBay asks for our refund, or for a report of a problem, by the date shown. eBay can have paid the buyer already without having taken it from us: the line says so, with the day.'],
          ['Cancellations', 'The system answers them after midnight, so they are not a decision, unless it could not answer one or its date has passed.'],
          ['Past the sending date', 'eBay\u2019s open orders past their date with <b>no tracking number anywhere</b>: order books, the hand-kept sheet, the tracking record, the couriers. An overdue order that has a number is looked up at the courier at that moment.'],
          ['No tracking number on eBay', 'The parcel was sent, or has arrived, and eBay was never given the number. Put the number on eBay.'],
          ['Messages', 'The customer service page\u2019s own rule: the newest message of a buyer about an item, not answered and not set aside, last 7 days.'],
          ['Older orders', 'From the last 10 days before today, not cancelled in the order book, no cost or no AliExpress number, no tracking number. An AliExpress order number typed in the tracking column is not a tracking number.'],
          ['Hand-kept order sheet', 'Yaseen Bhai\u2019s account keeps its own sheet, one tab a month. It is read too: this month\u2019s tab every 20 minutes, last month\u2019s every 2 hours. Management names the sheet; the address is kept in the database, never in the code.'] ] },
        { h: 'If something looks wrong', items: [
          'Open <b>Where each figure comes from, and when it was last read</b> at the foot of the page: each source with its time.',
          '<b>Which days are estimated, and why</b> (parts 2, 17 and 20) names the account, the day and the reason.',
          'A reading that fails is asked once more by itself, then named at the top with <b>Try again</b>. The last good figures stay, and nothing is shown as nought because it could not be read.',
          'The Ops Head does not see part 11 or the product and ad money lines: those are Management\u2019s only.'] }
      ],
      what: 'The front page of the business: the orders still to buy first, then what was kept, what needs a decision and why, then every other figure. Management and the Ops Head land here.',
      who: 'Management and Ops Head', source: 'The Engine: orders, day books, ad readings, eBay\u2019s Traffic Report, funds, cases, ratings. Opening it reads the funds and the cases that ask something of us from eBay itself, and changes nothing there',
      flow: [
        { k: 'auto', t: 'The clock reads itself every minute', d: 'Orders that came today, how many are bought, and the older ones still to buy, with their names.' },
        { k: 'auto', t: 'Everything else every 5 minutes', d: 'Only while the page is on the screen. Refresh reads it all at once.' },
        { k: 'person', t: 'You open a line under What needs your decision', d: 'The names are under it, with a way to the page where the work is done.' },
        { k: 'person', t: 'You mark it', d: 'It leaves the list at once and stands in the closed box <b>Done, for tomorrow or with the team</b>. <b>Done</b> holds for 7 days at most. <b>Tomorrow</b> puts it away for today. <b>Give to the team</b> also sends the Team Lead a portal message. <b>Bring back</b> undoes it.' },
        { k: 'check', t: 'Did something new come in on that line?', d: 'A mark holds only for what was there when it was pressed.',
          outs: [ { a: 'Something new', b: 'the line comes back' }, { a: 'The same or fewer', b: 'the line stays put away' } ] }
      ],
      bullets: [
        { h: 'What it does not do', items: [
          'It changes nothing on eBay, in the sheets or in a campaign. A mark is only a note on this page.',
          'The page before it is kept unchanged as <b>Old business overview</b>, at the end of the pinned list.' ] }
      ] },

    { key: 'overview', label: 'Old business overview', checked: '2 Jan 2027',
      detail: [
        { h: 'If a figure looks wrong \u2014 in order', items: [
          '<b>Is the day closed?</b> An open day is missing eBay fees that have not landed; the gap is honest.',
          '<b>Open Account health.</b> A quiet feed shows there before it shows anywhere else.',
          '<b>Open Truth Check.</b> It recomputes the figure by separately written code and shows both answers.',
          '<b>Check the Alerts centre.</b> The nightly checks (02:10 in winter, 03:10 in summer, UK) have probably already filed a letter naming the day and the numbers.',
          'Only then look at the sheets \u2014 Sales analysis is the sheets, this page is the live Engine.'] },
        { h: 'What feeds it', rows: [
          ['Orders', 'Synced every 5 minutes.'], ['Finances and fees', 'Hourly.'],
          ['Ads', 'Today\u2019s snapshot every 5 minutes in peak hours and every 15 outside them. eBay\u2019s official report is asked for once a night and collected as it lands.'],
          ['Cases and returns', 'Hourly. Buyer <b>messages</b> are watched separately on every account, every 2 to 30 minutes.'],
          ['The nightly check', '02:10 UK in winter, 03:10 in summer. Fifteen tests, a letter for each failure.'] ] },
        { h: 'The profit law, in full', rows: [
          ['Order earning', 'Sale price \u2212 eBay\u2019s real fees (the general-campaign ad fee is already inside those fees).'],
          ['Raw profit', '<b>0.8 \u00d7 (order earning \u2212 AliExpress cost) \u2212 CPC ad fees</b>, ex VAT.'],
          ['Why 0.8', '20% VAT owed on the sale, less the 20% reclaimed on the cost \u2014 the net is four fifths.'],
          ['Actual profit', 'Raw profit \u2212 returns.'],
          ['All ads incl VAT', '(general + CPC) \u00d7 1.2.'] ] },
        { h: 'What sits on the page, in order', items: [
          'The alert strip \u2014 anything needing a person today, above every number.',
          'The dispatch clock comes straight after the alerts: came in \u00b7 processed \u00b7 remaining, per account, refreshed every minute.',
          'Then sales and orders, Right now, organic against promoted, this month at a glance, and the collective figures for the dates you picked.',
          'Account ratings \u00b7 funds and VAT \u00b7 today and yesterday \u00b7 advertising \u00b7 returns, refunds and cases \u00b7 refund history \u00b7 account health \u00b7 account KPIs. The live listings table is on its own page, <b>Extras \u00b7 Live listings</b>.'] },
        { h: 'When two screens disagree', items: [
          'On a <b>closed day</b> this page and Sales analysis match to the penny.',
          'On a day still open, some eBay fees have not landed yet and an honest fallback is used \u2014 the small gap is fee completeness, not an error.',
          'A feed that is not wired yet <b>says so</b> rather than printing a zero.'] }
      ],
      what: 'The Business overview as it stood until 2 January 2027, kept unchanged at the owner\u2019s word. The whole business on one screen for any date range you choose: money, listings, advertising, returns and the health of each account.',
      who: 'Management and Ops Head', source: 'Live Engine reads \u2014 orders, finances, ads, cases',
      flow: [
        { k: 'person', t: 'You pick the window', d: 'A preset (today, yesterday, 3 to 7, 14 or 30 days) or your own two dates. Everything below re-reads for exactly that window.' },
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
          'Alert strip, dispatch clock, sales chart, collective figures, today and yesterday.',
          'Profitability split \u2014 chart, account ranking, mini tiles.',
          'Advertising with the ROAS gauge; returns and cases; the account-health grid.',
          'A feed that is not wired yet <b>says so</b> rather than showing an invented number.' ] }
      ] },

    { key: 'adtoolOverview', label: 'Advertising overview 1', checked: '2 Jan 2027',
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
          '<b>No account profit total appears here.</b> The Profit-based ROAS box has its own page, <b>Sold listings ROAS</b> (the owner took it off here on 2 Jan 2027). One chart does set ad spend against the order earning of the advertised sales over the last 14 days; that difference is not the full profit.',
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
        { k: 'stop', t: 'Nothing here is ever sent to eBay', d: 'And no account profit total appears here. The spend-against-earning chart is order earning less ad spend, not the full profit.' }
      ],
      bullets: [
        { h: 'What this page is', items: [
          'The merge of the two old screens: <b>What to do today</b> and <b>Today at a glance</b>.',
          'Every block is a shared function, so a tile <b>cannot read one way here and another way elsewhere</b> \u2014 there is only one of it.',
          'The listings table has its own page; day-by-day, budgets and weekdays are off this one. The account-to-account table (spend, ad revenue, ROAS) is the last block on the page.' ] },
        { h: 'Reading it', items: [
          'Spend bar \u2014 orange, and the only colour used for a loss. Orders bar \u2014 green.',
          'The four parts of the day are fixed: <b>Night 00\u201306 \u00b7 Morning 06\u201312 \u00b7 Afternoon 12\u201317 \u00b7 Evening 17\u201324</b>.',
          'The last block always tells you how up to date the rest is.' ] }
      ] },

    { key: 'adsOverview1', label: 'Advertising overview', checked: '2 Jan 2027',
      detail: [
        { h: 'The days', rows: [
          ['The boxes', 'Today, Yesterday, 3, 4, 5, 6 and 7 days, 2, 3 and 4 weeks, 30 and 31 days, Last month. The box pressed moves <b>every</b> part of the page.'],
          ['3 days to 31 days', 'End yesterday, and are set against as many days just before. Until eBay\u2019s report lands at about 08:05, yesterday stands on its closing readings.'],
          ['Today', 'Read every 5 minutes, against yesterday up to the same time of day. The first ad figures come at about 08:05; orders count from midnight.'],
          ['Last month', 'The whole month before this one, against the month before that.'],
          ['Accounts', 'The boxes move everything beneath them. Today by account stands above them: always today, always all accounts.'],
          ['Ad money', 'Before VAT, click ads and pay per sale together. Sales are the ones eBay credits to the ads.'] ] },
        { h: 'The day graph', rows: [
          ['Ad spend', 'Click ads and pay per sale, <b>with VAT</b>.'],
          ['Ad sales, after eBay fees', 'The sales eBay credits to the ads, less that day\u2019s share of eBay fees, read from the orders.'],
          ['Difference', 'That earning less the ad spend. <b>Product cost is not taken off yet.</b>'],
          ['The line', 'The same sales before fees against ad spend before VAT, beside \u201cPays for itself\u201d (which counts product cost) and your \u00a35 target.'],
          ['Pale days', 'Outside the chosen time. Today stands there until it is over.'] ] },
        { h: 'Where a listing is placed', rows: [
          ['Pays for itself', 'What \u00a31 of its ads must bring back after product cost and eBay fees: the break-even of Profit after ads.'],
          ['Earned well', 'Reached the ROAS that also leaves the company calculator\u2019s profit target.'],
          ['Paid its way', 'At or above its break-even, under that target.'],
          ['Cost too much', 'Sold through ads, and brought back less than its break-even.'],
          ['Sold nothing', 'Ad money and no ad sale. All of it counts as too much.'],
          ['Not placed', 'The listing has ended or has no cost on record. The closed note under the boxes says how much money that is.'] ] },
        { h: 'The lists', rows: [
          ['Costs too much', 'Spent about \u00a31 for each day of the period (\u00a32 at least for one day, \u00a37 for 7 days, \u00a326 for 30) and is under its break-even. Ads that need a change come first.'],
          ['Stopped paying \u00b7 Paying again', 'The period against the days before it, with that same least spend in both.'],
          ['Room for more', 'At its profit target in the period, and paying over 30 days too.'],
          ['My decisions', 'Everything you chose, newest first.'] ] },
        { h: 'The suggestion', rows: [
          ['Pause its click ad', 'Under break-even in the period and over 30 days.'],
          ['Lower the bid', 'The same, with 40 clicks or more, when a cheaper click of 10p or more would pay. The figure shown is what a click earns enough to carry.'],
          ['Leave it running', 'A weak week in a month that pays, an ad that pays again, one that has stopped, or a listing with pay per sale only.'],
          ['Raise the bid', 'Room for more.'] ] },
        { h: 'The hours', rows: [
          ['Three rows', 'Ad cost of one order, ad money spent, and orders, for all 24 hours.'],
          ['Night money', 'eBay\u2019s first reading of a day, at about 08:05, holds everything since midnight in one sum. It is spread over those hours, half evenly and half by each hour\u2019s orders, and drawn pale with \u2248, as on Advertising overview 1.'],
          ['Compared', '08:00 to 23:00, where the hour has at least 5 orders and 1.5% of them. A brighter bar is 15% dearer than the average.'],
          ['00:01 to 07:01', 'Click ads are off and the money is an estimate, so those hours are not compared.'] ] }
      ],
      what: 'What \u00a31 of ads brought back, why it changed, where the ad money went and which ads to act on. The first overview stays as it was, now named Advertising overview 1, at the end of the pinned list.',
      who: 'Management', source: 'The advertising Engine\u2019s listing days and hours, and Profit after ads for what each listing needs',
      flow: [
        { k: 'auto', t: 'Today by account stands at the top', d: 'The same block and the same figures as on Advertising overview 1, read again every 5 minutes. The owner\u2019s order, 2 January 2027: Today by account, the day graph, the hour graph, then the rest.' },
        { k: 'auto', t: 'The day graph follows', d: 'What \u00a31 brought back, with ad spend, ad sales after eBay fees and the difference as bars: the figures of the first overview\u2019s chart.' },
        { k: 'auto', t: 'Then the hour graph', d: 'Ad cost of an order, ad money and orders of each hour, the night\u2019s money spread over its hours as an estimate. The owner\u2019s word, 2 January 2027.' },
        { k: 'person', t: 'You press one of the thirteen period boxes and an account', d: 'What \u00a31 brought back, against the days before, with the three things that moved it: buyers in every 100 clicks, the value of a sale and the price of a click.' },
        { k: 'person', t: 'You press a colour', d: 'Earned well, Paid its way, Cost too much or Sold nothing opens its listings in the list below.' },
        { k: 'person', t: 'You press a choice on an ad', d: 'Pause its click ad, lower the bid, raise the bid or leave it running. <b>It is saved and nothing else: nothing on eBay changes.</b> Press it again to take it off.' },
        { k: 'auto', t: 'The choice is measured', d: 'The 7 days before against the 7 days after, the day itself left out. No verdict before seven whole days.' }
      ],
      bullets: [
        { h: 'Reading it', items: [
          'Gold is below the line it needs. The dashed line is your \u00a35 target.',
          'A figure that cannot be read says so and can be asked again. It is never shown as nought.',
          '<b>Product history</b> opens under the ad, on the same page.' ] }
      ] },

    { key: 'dashboard', label: 'Sales analysis', checked: '2 Jan 2027',
      detail: [
        { h: 'The days and the accounts', rows: [
          ['Yesterday, 3, 4, 5, 6, 7 and 30 days', 'End yesterday, and are set against the same number of days just before.'],
          ['This week \u00b7 This month', 'From Monday, or from the 1st, to yesterday, against the same days of last week or last month. On a Monday and on the 1st the box rests until the first whole day is over.'],
          ['Last week \u00b7 Last month', 'Whole, against the whole one before.'],
          ['Own dates', 'Up to 124 days, against as many days before.'],
          ['Accounts', 'The boxes move the whole page, the graph at the top too. Rabia Masood and Yaseen Bhai have no order book: their rows are estimates and stay out of the total.'] ] },
        { h: 'How the money is counted', rows: [
          ['Kept', 'The order book\u2019s own profit after the supplier, every advert, eBay\u2019s fees, VAT and refunds.'],
          ['A day not in the book yet', 'Estimated from eBay\u2019s sales and that account\u2019s usual shares. The line under the boxes says how many account days are estimated.'],
          ['A product', 'Its orders, less <b>all</b> its ads of the period, also on days it sold nothing. Each account is then fitted to its order book, by 0.8 to 1.25 at most; what is left over is said in words above the three figures.'],
          ['Refunds still to come', 'The usual rate is read from sales 35 to 150 days old. What this period is short of it is shown as \u201cmay still come\u201d.'],
          ['Ads on days with no sale', 'The day\u2019s advert total less what sits on the day\u2019s item rows. Only days whose book is written are counted.'] ] },
        { h: 'The lists and the suggestion', rows: [
          ['Losing money', 'Sold in the period and kept less than nothing.'],
          ['Fell most \u00b7 Grew most \u00b7 Earning most', 'Start at \u00a310 for four weeks or more, \u00a35 for a week or more, \u00a32 for fewer days.'],
          ['The gold outline', 'Raise the price when a rise of 5% or less stops the loss. Find a cheaper supplier when a sale earns under \u00a31.50 before ads. Else lower the ads. Under 3 sales: watch.'],
          ['Raise the price by', 'The loss on a sale divided by 0.66, because about a third of a rise goes to eBay and VAT.'] ] }
      ],
      what: 'What the business kept, why it changed, and which products to act on, for any days and any account.',
      who: 'Management; Ops Head without the product part', source: 'The order books (Sales Analysis sheets), mirrored every 15 minutes, and the advertising Engine for each product\u2019s ads',
      flow: [
        { k: 'auto', t: 'The earnings graph stays at the top', d: 'Order earning, AliExpress cost and actual profit: one month of days, 52 weeks or 12 months. The owner\u2019s word, 2 January 2027.' },
        { k: 'person', t: 'You press the days and the account', d: 'The profit kept, the change against the days before, and the steps between the two. Press a step to see which account caused it.' },
        { k: 'person', t: 'You open a product that lost money', d: 'One sale is broken into price, costs, ads and refunds, with what would stop the loss, and its Product history opens under it.' },
        { k: 'person', t: 'You press a choice', d: 'Raise the price, find a cheaper supplier, lower the ads, stop selling, or watch. <b>It is saved and nothing else: nothing on eBay changes.</b> Press it again to take it off.' },
        { k: 'auto', t: 'The choice is measured', d: 'Profit of the 30 days before against the days since, up to 30. No verdict before a week has passed. My decisions keeps them all.' }
      ],
      bullets: [
        { h: 'Lower on the page', items: [
          '<b>Day by day, week by week, month by month</b>: gold is a loss.',
          '<b>Pace of the month</b>: this month beside the two before it, on the same day of the month.',
          '<b>Accounts</b>: press a name to see the whole page for that account.' ] },
        { h: 'When two pages differ', items: [
          '<b>The graph at the top draws the same profit as the page</b>: its green bars are the order books\u2019 final figure, a day not written yet estimated in the same way, from July 2026 when the books begin. The yellow and red bars hold all eight accounts, the green bars the six with a book.',
          'A closed day is the order book\u2019s own figure. If it looks wrong, it is put right in the book.',
          '<b>Profit after ads</b> and <b>Sold listings ROAS</b> count order by order and are not fitted to the books, so a product can differ by a few pence a sale.' ] }
      ] },

    { key: 'adsCentre', label: 'Ads command centre', checked: '2 Jan 2027',
      detail: [
        { h: 'Product history opens in place', rows: [
          ['Where', 'On every page of the portal: a press on <b>History</b>, on <b>Product history</b>, or on a listing\u2019s title opens its whole history under that row or card, on the same page (owner, 2 Jan 2027). A second press, or <b>Close</b>, shuts it.'],
          ['Closed at the bottom', '<b>PPC rules</b>, <b>Week-to-week behaviour</b> and <b>Pattern changes</b> are three drop-downs at the end of every history; a press on the arrow opens one.'],
          ['What it holds', 'Everything the Product history page holds: every tab, day, price, advert and note. <b>Own page</b> in its corner opens it alone in a new tab, as does Ctrl and a press.'] ] },
        { h: 'Working the board', items: [
          '<b>Red waste rows first</b> \u2014 \u00a33+ today with no order. That is the owner\u2019s rule and it outranks everything else on the page.',
          'Before pausing, open the listing\u2019s <b>Product history</b>: a listing with a dead supplier should be fixed, not just silenced.',
          '<b>ROAS 5 protects only a new listing from its revision.</b> The \u00a32 brake and the \u00a35 stage still apply to it.',
          'Pausing is reversible; ending is not possible here by design, because an ended ad\u2019s figures can never be read back.',
          'All seventeen rules were switched <b>on</b> on 21 December 2026, so an ad may already have been stopped before you look. Read <b>Ads stopped by the system today</b> first. Where a rule is off, the decision is yours.'] },
        { h: 'Fleet reference points, December 2026', rows: [
          ['Breakeven ROAS', 'About 3.'], ['Fleet ROAS', '3.66 over October; 2.9\u20133.4 in mid-December.'],
          ['Cost per click', '\u00a30.14\u2013\u00a30.16, steady.'],
          ['Loss-making spend', '146 listings carried 30% of all spend in the October audit.'],
          ['Paused ads inside running campaigns', '646 against 1,674 active, fleet-wide, on 21 December.'] ] },
        { h: 'Numbers that decide the board', rows: [
          ['The waste line', '<b>\u00a33 or more spent today with no sale credited to the ad</b> \u2014 those rows lead the table, in red. The listing may still have sold without the ad, so check its orders.'],
          ['Readings in peak hours', 'A listing is read every <b>5 minutes</b>.'],
          ['Readings outside them', 'Every <b>15 minutes</b>.'],
          ['The sampler\u2019s slot', 'It is offered a turn every 2 minutes. The advertising rules run in a separate slot and judge each new reading once.'],
          ['Quiet hours', '00:00\u201307:00 \u2014 the PPC rules stop or resume nothing by performance inside them. The midnight night pause (00:01), the 07:01 restore and the peak-hours switch still act.'],
          ['Daily send cap', '2,000 changes per account per day for the PPC rules, and a separate 600 for the peak-hours switch.'] ] },
        { h: 'The standing law', items: [
          '<b>Pause only.</b> A CPC ad is never ended, removed or archived, and a campaign is never ended \u2014 an ended ad\u2019s figures can no longer be read back from eBay.',
          'Pay-per-sale memberships (General / General Dynamic) may be added and removed: they cost nothing unless the item sells.',
          '<b>A person\u2019s decision stands.</b> No rule turns on an ad that somebody turned off by hand.',
          'A <b>Team Lead sees this page in full</b>, ad revenue, ROAS and item profit included \u2014 the owner opened it on 21 November. Earnings stay hidden from the role elsewhere.'] },
        { h: 'Before you decide', items: [
          'Every night at <b>22:11 UK</b> the <b>Changes report</b> lists every action the rules took that day, item by item, with a PDF; today so far can be opened at any time.'] }
      ],
      what: 'Where the advertising is actually watched and acted on: what every account and every listing is spending today, and what is wasting money. For Management, each product\u2019s history box opens with its profit-per-order-after-ads graph (see Profit after ads).',
      who: 'Advertising Manager, Management, Ops Head, Team Lead', source: 'The intraday snapshot, read every 5 minutes in peak hours and every 15 outside',
      flow: [
        { k: 'auto', t: 'The sampler takes its readings', d: 'It is offered a turn every 2 minutes. Inside peak hours a listing is read every 5 minutes, outside them every 15.' },
        { k: 'auto', t: 'The waste alarm sorts the board', d: 'A listing that has spent \u00a33 or more today with no sale credited to the ad goes to the <b>top of the table, in red</b>. That is the owner\u2019s rule and nothing outranks it.' },
        { k: 'check', t: 'Is a rule switched on for this?', d: 'Each of the seventeen advertising rules has its own switch. All were turned ON on 21 December 2026. A rule sends to eBay only for an account whose own live switch is on; for the others it only writes down what it would have sent.',
          outs: [ { a: 'Switch on', b: 'the rule may pause an ad by itself' }, { a: 'Switch off', b: 'the page only shows it \u2014 a person decides' } ] },
        { k: 'person', t: 'You act on the row', d: 'Open its Product history here. To hold it, change its hours or campaign, or blacklist it from CPC, go to the Peak time pages. A went-negative listing is acknowledged here, with a comment.' },
        { k: 'stop', t: 'Pause only \u2014 never end', d: 'The portal never ends, removes or archives a cost-per-click ad and never ends a campaign. \u201cStopped\u201d means paused, nothing else: an ended ad\u2019s figures can no longer be read back from eBay.' }
      ],
      bullets: [
        { h: 'The standing law', items: [
          '<b>Pause only.</b> A CPC ad is paused, never ended, removed or archived; a campaign is never ended.',
          'Pay-per-sale memberships (General / General Dynamic) may be added and removed \u2014 they cost nothing unless the item sells.',
          '<b>A person\u2019s decision stands.</b> No rule ever turns an ad back on that somebody turned off by hand.' ] },
        { h: 'What you see', items: [
          'Combined tiles \u2192 one card per account \u2192 the per-item board, in eBay\u2019s own vocabulary.',
          'Waste rows first and red: <b>\u00a33+ spent today, no sale credited to the ad</b>.',
          'Went-negative signals for the day sit on the page and can be acknowledged with a note.',
          'A <b>Team Lead sees this page in full</b>, earnings included (owner, 21 November).',
          '<b>Market data</b> (27 Dec 2026): a click box on every listing. One click and it fills itself, nothing is typed: the portal finds this listing\u2019s <b>best competitor</b> on eBay UK (the same product sold by somebody else, the one that has sold the most) and shows the Product Hunt page\u2019s decision brief for it: the verdict, the market from Terapeak, that listing\u2019s own sales history, the life cycle, competition and room. Other sellers of the product are one click away. A box you opened stays open through the page\u2019s own refreshes. When nobody words the product our way it is found by its <b>photograph</b>; when eBay cannot be searched that day, the closest Terapeak best seller stands in, named as such, and the listing is searched after midnight UK. Under the brief stand the <b>decision graphs</b> (28 Dec 2026), 14 pictures side by side in one run, each with its finding in one sentence and a small tag for its stage; the drawn ones come first, the ones with no data last. <b>Hunting</b>: open water (sold against listings), crowding (the gap between the two lowest delivered prices), life cycle (this 30 days against the 30 before), the supplier\u2019s rating. <b>Sell or skip</b>: money steps, the strongest lever, the profit hill by price, the risk picture (20,000 tries), delivery speed. <b>After launch</b>: needed ROAS, bad luck or bad product, the next pound of adverts, signal or noise, reputation. They are worked on the company calculator with the \u00a33 and \u00a32 bars, from the listing\u2019s own price, cost, orders and adverts. A product that holds \u00a32 but not \u00a33 when things go a bit wrong is named an idea. <b>Information only</b>: no graph blocks, prices, pauses or lists anything. A graph with a missing input says NO DATA and names what is missing. The three advert graphs are shown to Management.' ] }
      ] },

    { key: 'ppc', label: 'The 17 advertising rules', checked: '22 Dec 2026',
      detail: [
        { h: 'Before turning a switch on', items: [
          'Ask for a <b>dry run</b> of a past day first; there is no button for it in the portal. The 19 December run would have paused <b>340 of 1,038</b> all-day listings overnight.',
          'All seventeen were switched on together on 21 December 2026, so use the nightly <b>Changes report</b> on the Ads command centre to see what each rule did. From here, change <b>one switch at a time</b> and leave it a day.',
          'Every action is written down. A pause or resume sent to eBay can be undone by <b>Management or the Ops Head, within 7 days</b>, on the Live apply page. Pay-per-sale adds and removals have no undo button, and switching a rule off does not undo what it already sent.',
          'No rule will ever touch an ad a person turned off by hand \u2014 on eBay, or with the Pause / Remove buttons here (each written down as a management decision). Inside 00:00\u201307:00 no rule stops or resumes an ad by performance; the midnight pause, the 07:01 restore and the hourly gaps-and-doubles check do run.',
          'A listing handed over for revision <b>stays paused until the revision agent hands it back</b>. On 21 December 43 were handed over and the agent was not connected yet, so check that queue.'] },
        { h: 'Every figure the rules run on', rows: [
          ['The brake', '\u00a32 inside a session with nothing sold \u2014 counted again from the last order.'],
          ['The stage', '\u00a35 with <b>no order</b> sends the listing to its next revision early. With an order it runs on to its revision date. Each revision gives a fresh \u00a35.'],
          ['All-day \u00a33 stop', '\u00a33 today with no order, and only if ROAS is under 3.5 on <b>both</b> the last 3 and the last 7 days. A listing that sold today is not capped.'],
          ['Own campaign', '\u00a33 a day for a new listing.'],
          ['All-day ROAS floor', '3.5 \u2014 and only when both the 3-day and 7-day windows are under it.'],
          ['Skips its revision', 'A new listing at ROAS 5 or more in its own campaign. It is not exempt from the other rules.'],
          ['Night pause', 'All-day listings under ROAS 4.'],
          ['Morning test', 'ROAS <b>above</b> 3 over 3 mornings. Exactly 3 fails, and a fail means out of CPC.'],
          ['Transition', '48 hours all day on the \u00a32 brake.'],
          ['First revision', '72 hours. Second revision: 7 days. Both are counted from 06:00 the morning after go-live. The revision agent makes the SQR campaign; the portal only records it.'],
          ['Three days running', '3.'],
          ['Hours', 'Morning 09\u201313 \u00b7 evening 17\u201322 \u00b7 the day starts at 06:00.'],
          ['Night pause / restore', 'midnight (00:01) state stored and every CPC ad paused \u00b7 07:01 put back exactly as it stood, except a listing held off by hand, paused by a person, blacklisted from CPC, or held by another rule.'],
          ['Quiet hours', '00:00\u201307:00 \u2014 the night pause, the dawn restore and the peak-hours switch are exempt.'],
          ['General bid', '10% \u00b7 price split \u00a315 \u00b7 send cap 2,000 per account per day.'] ] },
        { h: 'How a switch behaves', items: [
          '<b>All seventeen have been on since 21 December 2026.</b> Management or the Ops Head switches them on the <b>Live apply</b> page of the advertising portal.',
          'A <b>dry run</b> can replay a whole past day without touching eBay. It has no button in the portal: ask for it.',
          'Every stop, revision, fresh \u00a35 and move is written on the Ads command centre and under that listing\u2019s Product history. Only pauses and resumes can be undone, by Management or the Ops Head, within 7 days.',
          'Day 1 of a listing starts at <b>06:00 the morning after go-live</b>.'] },
        { h: 'What the dry run of 19 December showed', items: [
          '1 morning \u00a32 stop \u00b7 0 evening stops \u00b7 2 all-day \u00a33 stops \u00b7 87 new items taken in.',
          'The night rule would have paused <b>340 of 1,038</b> all-day listings under ROAS 4.',
          'The hourly gap-and-double check found 5 gaps and 563 doubles.'] },
        { h: 'Before you decide', items: [
          '<b>Each account has its own live switch.</b> A rule that is on sends nothing for an account whose switch is off; it only records \u201cwould send\u201d. On 22 December all were on except <b>Rabia Masood</b>.',
          '<b>Yaseen Bhai and Rabia Masood are hand-worked</b>: they get no new-listing campaign and the hourly gaps-and-doubles check leaves them alone.'] }
      ],
      what: 'The owner\u2019s own advertising rulebook, built into the Engine on 20 December 2026. Every rule has its own switch. All were turned on on 21 December 2026.',
      who: 'Only Management and the Ops Head turn the switches', source: 'The figures are printed from the Engine, never typed on a page',
      flow: [
        { k: 'start', t: 'A listing goes live', d: 'Its day 1 starts at 06:00 the next morning, UK time.' },
        { k: 'auto', t: 'Rule 1 \u00b7 it gets its own campaign at \u00a33 a day', d: 'One campaign for one new listing.' },
        { k: 'auto', t: 'Rule 3 \u00b7 \u00a35 to spend before the first revision', d: 'If the \u00a35 goes with no order the ad is paused, marked \u201cWaiting for revision\u201d. With an order it runs on to its revision date.' },
        { k: 'check', t: 'Rule 2 \u00b7 the \u00a32 brake', d: 'Inside a session, \u00a32 spent with nothing sold stops the ad. After an order the \u00a32 is counted again from that order.',
          outs: [ { a: 'Sold', b: 'the count restarts from the sale' }, { a: 'Nothing sold', b: 'paused for that session' } ] },
        { k: 'auto', t: 'Rule 4 \u00b7 after 72 hours, the first revision', d: 'The listing is handed to the revision agent and its ad is <b>paused until the agent hands it back</b>. Rule 5: the same after 7 days, when the agent also makes an SQR campaign.' },
        { k: 'auto', t: 'Rules 9 to 13 \u00b7 the all-day life', d: 'An all-day item under 3.5 ROAS on both the 3-day and the 7-day window stops for the day at \u00a33 with no order and moves to the mornings. Three mornings above ROAS 3 pass the test; under that it leaves CPC. A pass earns 48 hours all day on the \u00a32 brake. A listing stopped three days running without an order also leaves CPC.' },
        { k: 'auto', t: 'Rule 16 \u00b7 midnight, the night pause', d: 'At 00:01 UK the state of every CPC ad is stored (read from eBay itself for the desk campaigns), then every running ad is paused for the night \u2014 all items, top sellers included (owner, 23 and 28 Dec).' },
        { k: 'auto', t: 'Rule 17 \u00b7 06:01 everything back as it was', d: 'What the night paused is put back, except a listing held off by hand, blacklisted from CPC, or held by another rule.' },
        { k: 'check', t: 'Rule 7 \u00b7 ROAS 5 skips the revision', d: 'A new listing at ROAS 5 or more in its own campaign is not sent for that revision. The \u00a32 brake and the \u00a35 stage still apply.' }
      ],
      bullets: [
        { h: 'Every rule, by its number', items: [
          '<b>1</b> \u2014 one campaign for each new listing, \u00a33 a day.',
          '<b>2</b> \u2014 the \u00a32 brake in the morning, counted again from the last order.',
          '<b>3</b> \u2014 \u00a35 with no order: paused, Waiting for revision.',
          '<b>4</b> \u2014 first revision after 72 hours, handed to the revision agent.',
          '<b>5</b> \u2014 second revision after 7 days; the revision agent makes the SQR campaign.',
          '<b>6</b> \u2014 out after the last \u00a35.',
          '<b>7</b> \u2014 a new listing at ROAS 5 skips its revision; other rules still apply.',
          '<b>9</b> \u2014 the \u00a33 rule on all-day items (3-day and 7-day ROAS both under 3.5).',
          '<b>10</b> \u2014 back through the morning: three mornings and the morning test.',
          '<b>11</b> \u2014 the transition: 48 hours all day on the \u00a32 brake.',
          '<b>12</b> \u2014 evening peak on the \u00a32 brake, each session counted by itself.',
          '<b>13</b> \u2014 stopped three days running with no order: off the list and out of CPC.',
          '<b>14</b> \u2014 out of CPC: paused, then into General Dynamic or General at 10%.',
          '<b>15</b> \u2014 gaps and doubles, checked every hour.',
          '<b>16</b> \u2014 midnight (00:01): state stored, every CPC ad paused.',
          '<b>17</b> \u2014 06:01: the night\u2019s pauses put back, except listings a person or another rule holds off.',
          '<b>Readings</b> \u2014 every 5 minutes inside peak hours, sparing outside.' ] },
        { h: 'The figures \u2014 all of them', items: [
          'Brake <b>\u00a32</b> \u00b7 stage <b>\u00a35</b> \u00b7 all-day stop <b>\u00a33</b> with no order \u00b7 own campaign <b>\u00a33 a day</b>.',
          'All-day ROAS floor <b>3.5</b> \u00b7 a new listing skips its revision at ROAS <b>5</b> \u00b7 night pause under ROAS <b>4</b>.',
          'Morning test: ROAS <b>above 3</b> over <b>3</b> mornings.',
          'Transition <b>48 hours</b> \u00b7 first revision <b>72 hours</b> \u00b7 second revision <b>7 days</b> \u00b7 three days running <b>3</b>.',
          'ROAS windows: <b>3 days</b> and <b>7 days</b>. General bid <b>10%</b>. Price split <b>\u00a315</b>.',
          'Morning hours <b>09\u201313</b> \u00b7 evening hours <b>17\u201322</b> \u00b7 the day starts at <b>06:00</b>.',
          'Night pause <b>00:01</b> (midnight) \u00b7 restore <b>07:01</b> \u00b7 quiet hours <b>00\u201307</b> (a rule may not stop or resume inside them; the night pause, the dawn restore and the peak-hours switch are exempt).',
          'Readings every <b>5</b> minutes in peak, <b>15</b> outside. At most <b>2,000</b> changes sent per account per day.' ] },
        { h: 'How a switch behaves', items: [
          'All were switched <b>on</b> on 21 December 2026. Management or the Ops Head changes them on the Live apply page. Switching off stops new decisions; it undoes nothing.',
          'A dry run can say what a rule <b>would</b> have done on a past day. It has no button in the portal: ask for it.',
          'Every stop, revision, fresh \u00a35 and move is written on the Ads command centre and under that listing\u2019s Product history. Pauses and resumes can be undone by Management or the Ops Head within 7 days.' ] }
      ] },

    { key: 'activeListings', label: 'All Account Listings', checked: '2 Jan 2027',
      detail: [
        { h: 'Product history opens in place', rows: [
          ['Where', 'On every page of the portal: a press on <b>History</b>, on <b>Product history</b>, or on a listing\u2019s title opens its whole history under that row or card, on the same page (owner, 2 Jan 2027). A second press, or <b>Close</b>, shuts it.'],
          ['Closed at the bottom', '<b>PPC rules</b>, <b>Week-to-week behaviour</b> and <b>Pattern changes</b> are three drop-downs at the end of every history; a press on the arrow opens one.'],
          ['What it holds', 'Everything the Product history page holds: every tab, day, price, advert and note. <b>Own page</b> in its corner opens it alone in a new tab, as does Ctrl and a press.'] ] },
        { h: 'What to check on a listing here', items: [
          'Is it still live \u2014 ended listings are marked every 15 minutes, so a listing shown live was live within the quarter-hour.',
          'The chip speaks for the <b>row</b>, not for every figure: <b>API</b> means eBay itself listed it. The cost and supplier on an API row can still come from the workbooks.',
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
          'Read-only in this version \u2014 editing a campaign from the row is a later phase.',
          '<b>Market data</b> (27 Dec 2026): a click box on every listing. One click and it fills itself, nothing is typed: the portal finds this listing\u2019s <b>best competitor</b> on eBay UK (the same product sold by somebody else, the one that has sold the most) and shows the Product Hunt page\u2019s decision brief for it: the verdict, the market from Terapeak, that listing\u2019s own sales history, the life cycle, competition and room. Other sellers of the product are one click away. A box you opened stays open through the page\u2019s own refreshes. When nobody words the product our way it is found by its <b>photograph</b>; when eBay cannot be searched that day, the closest Terapeak best seller stands in, named as such, and the listing is searched after midnight UK. Under the brief stand the <b>decision graphs</b> (28 Dec 2026), 14 pictures side by side in one run, each with its finding in one sentence and a small tag for its stage; the drawn ones come first, the ones with no data last. <b>Hunting</b>: open water (sold against listings), crowding (the gap between the two lowest delivered prices), life cycle (this 30 days against the 30 before), the supplier\u2019s rating. <b>Sell or skip</b>: money steps, the strongest lever, the profit hill by price, the risk picture (20,000 tries), delivery speed. <b>After launch</b>: needed ROAS, bad luck or bad product, the next pound of adverts, signal or noise, reputation. They are worked on the company calculator with the \u00a33 and \u00a32 bars, from the listing\u2019s own price, cost, orders and adverts. A product that holds \u00a32 but not \u00a33 when things go a bit wrong is named an idea. <b>Information only</b>: no graph blocks, prices, pauses or lists anything. A graph with a missing input says NO DATA and names what is missing. The three advert graphs are shown to Management.' ] }
      ] },

    { key: 'goLive', label: 'Go-live desk', checked: '22 Dec 2026',
      detail: [
        { h: 'What goes wrong at go-live', items: [
          '<b>Item ID not entered</b> \u2014 the single most expensive mistake on this desk: the Advertising Manager gets no campaign task, and the lister\u2019s work stays open. (The portal still gives a listing it finds on eBay its own campaign overnight.)',
          'Published on the wrong account \u2192 the campaign and the books follow the account, so this has to be caught here.',
          'Sent back with a vague note \u2192 the lister cannot act on it. The page refuses an empty note.',
          'A draft reappearing after you published it is not a bug \u2014 the desk remembers; a reappearance means the Item ID never landed.'] },
        { h: 'What happens after the Item ID is entered', items: [
          'At once: a <b>campaign task</b> for the Advertising Manager, and the listing task is completed. Overnight, about 00:05 UK in winter, the portal makes the listing its own campaign at <b>\u00a33 a day</b>; day 1 starts 06:00.',
          '<b>No supplier task is raised</b>; that was retired on 14 October. The hunt\u2019s supplier links are saved with the listing.',
          'No revision task is raised now. Seven days after go-live the listing appears on the Advertising Manager\u2019s 7-day Revision page, and his decision raises the lister\u2019s task.'] },
        { h: 'Rules of the desk', rows: [
          ['Who may publish', 'Only the named publishers \u2014 the server decides that, not the screen.'],
          ['Publishing itself', 'Happens on eBay, as the account. The portal does not publish for you.'],
          ['Sending a draft back', 'Returns it to the lister with your note, and it appears on Listing corrections.'],
          ['A published draft', 'Does not come back on refresh \u2014 the desk remembers what it has dealt with.'],
          ['After go-live', 'At UK midnight every Item Lister and Listing Manager is topped up to <b>eleven</b> open listing tasks from the Send to listers box.'] ] },
        { h: 'Before you decide', items: [
          '<b>Delete draft</b> removes the draft for good and cannot be undone; use Send back unless it must never go live.',
          'Listings on Yaseen Bhai and Rabia Masood get no automatic campaign and no 7-day revision: they are worked by hand.'] }
      ],
      what: 'Where a lister\u2019s finished draft is published on eBay and becomes a real listing.',
      who: 'Only the named publishers see it and may publish', source: 'The listing work store',
      flow: [
        { k: 'person', t: 'A lister finishes a draft and leaves it', d: 'It arrives on this desk straight away. The desk is shared: every publisher sees every waiting draft.' },
        { k: 'person', t: 'A publisher opens the draft on eBay and publishes it', d: 'The portal does not publish for you \u2014 you do it on eBay, as the account.' },
        { k: 'person', t: 'You type the Item ID back into this page', d: 'This is the step that matters. Nothing downstream happens until the Item ID is entered here.' },
        { k: 'auto', t: 'Entering the Item ID closes the listing task', d: 'It raises one task, the campaign task for the Advertising Manager. The listing\u2019s own \u00a33 campaign follows overnight, and its 7-day revision comes from the listing\u2019s own clock.' },
        { k: 'check', t: 'Not good enough to publish?', d: 'Send it back instead.',
          outs: [ { a: 'Send back', b: 'returns to the lister with your note' }, { a: 'Publish', b: 'enter the Item ID here' } ] },
        { k: 'auto', t: 'A published draft does not come back', d: 'The desk remembers what it has dealt with, so a draft you just made live cannot reappear on the next refresh.' }
      ],
      bullets: [
        { h: 'The chain', items: [
          'Lister leaves the draft \u2192 publisher publishes on eBay \u2192 <b>Item ID typed here</b> \u2192 campaign task for the Advertising Manager \u2192 own \u00a33 campaign overnight \u2192 7-day revision.',
          'Only the named publishers may publish; the server decides that, not the screen.',
          'Returning a draft reassigns it \u2014 it goes back to the lister with the note you wrote.' ] },
        { h: 'After go-live', items: [
          'At UK midnight every lister\u2019s desk is <b>topped up to eleven</b> open listing tasks from the Send to listers box.',
          'The new listing enters the advertising rules at Rule 1: its own campaign at \u00a33 a day, day 1 starting 06:00 the next morning.' ] }
      ] },

    { key: 'huntQueue', label: 'Hunt approvals', checked: '28 Dec 2026',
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
          ['Who may open it', 'Reviewers, from Hunt approvals \u2192 Backup sheet. Hunters are not given the link \u2014 it holds every hunter\u2019s rows and profit figures.'] ] },
        { h: 'Before you decide', items: [
          '<b>Send back for revision</b> and <b>Not approved</b> both need a written comment; a send back also gives the hunter a task due in 24 hours.'] }
      ],
      what: 'Where a hunter\u2019s proposed product is approved, refused, or sent back for more work.',
      who: 'Management and Ops Head decide \u2014 a Team Lead and the hunters can look but not decide', source: 'The hunting database, mirrored live into a backup workbook',
      flow: [
        { k: 'person', t: 'A hunter submits a product', d: 'The full hunt \u2014 the product, its supplier links, the competitor reading and the hunter\u2019s own profit calculation.' },
        { k: 'auto', t: 'It is written into the backup workbook the same moment', d: 'Pending for approval \u00b7 Approved \u00b7 No approved \u2014 the same columns as the database.' },
        { k: 'person', t: 'A reviewer decides', d: 'Approved, Not approved, or Revision required. A refusal carries a reason \u2014 the chips write it for you.' },
        { k: 'check', t: 'Does it clear the money test?', d: 'The \u00a34 profit principle is the standing rule.',
          outs: [ { a: 'Under \u00a34, thin margin, or the AliExpress price is high against the competitor', b: 'refuse, with the reason' }, { a: 'Clears it', b: 'approve' } ] },
        { k: 'auto', t: 'Every 5 minutes the mirror is repaired', d: 'A status edited straight in a sheet, a row somebody dragged, a write that never landed \u2014 the sweep finds it and puts it back.' },
        { k: 'auto', t: 'Approved products reach the listers', d: 'They wait in the Send to listers box. Management or the Ops Head sends them by hand, and at UK midnight each lister is topped up to eleven open listing tasks from it, oldest approval first.' }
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
          'Reviewers reach it from <b>Hunt approvals \u2192 Backup sheet</b>.',
          'A hunter given the <b>wide view</b> (Hunting dashboard \u2192 Criteria & weights) also has <b>Revision returns</b> and the two sidebar counts (28 Dec 2026). Reading only: the server takes a decision from Management and the Ops Head alone.' ] }
      ] },

    { key: 'tracking', label: 'eBay Live Tracking', checked: '28 Dec 2026',
      detail: [
        { h: 'Judging a slow parcel', items: [
          '<b>Still in China past day 4</b> \u2192 the supplier is slow, not the courier. That is a Supplier sourcing problem.',
          '<b>Arrived UK, no courier scan</b> \u2192 wait a day; the handover scan is the usual gap.',
          '<b>No movement at all past day 11</b> \u2192 treat it as late and possibly lost. Name a replacement or refund only when the courier has <b>confirmed</b> it lost in transit.',
          'Delivered means the tracking says so. The sheet saying so is not evidence.',
          'Fleet reference: <b>76.5%</b> of parcels arrive inside 7 days, and the China leg is <b>59%</b> of the gap on the slow ones.'] },
        { h: 'The clock on a parcel', rows: [
          ['Books mirrored', 'Every 15 minutes \u2014 each account\u2019s day tabs, row colours included, because a colour carries meaning.'],
          ['Tracking read', '<b>Every hour from 07:00 to 21:00 UK</b> until delivered.'],
          ['Days on the page', '1 to 13 \u2014 day 1 is today\u2019s orders, day 13 the orders placed thirteen days ago; they roll forward at midnight.'],
          ['Longer spans', '15, 20, 25, 30 days, or your own two dates.'],
          ['Yellow or orange row', 'A cancelled order \u2014 taken out of the day\u2019s count. The team must paint <b>yellow</b>. Orange counts only when the Engine accepted the cancellation itself; a row painted orange by hand is still counted.'],
          ['The day total', 'Tallied against eBay\u2019s own order list. The day\u2019s number is absolute, not the sheet\u2019s opinion.'],
          ['Delivered', 'Confirmed from the tracking, never from what the sheet says.'] ] },
        { h: 'The speed tiers', items: [
          'Everything delivered <b>by day 7\u201310</b> \u00b7 <b>by day 11\u201315</b> \u00b7 <b>later</b>.',
          'The standing re-valuation runs at <b>00:00, 12:00 and 17:00 UK</b>, takes a daily snapshot, and marks each listing new, improved, worsened or dropped.'] },
        { h: 'The supplier problems card', items: [
          'Up to <b>three supplier links per selling listing</b>, covering everything that sold in the last 28 days.',
          'Since 28 December each link is read through the company\u2019s <b>AliExpress connection</b>: whether the product is there and on sale, its price, stock, and whether it comes to the UK. \u201cGone\u201d and \u201cno UK\u201d are asked <b>twice</b> before they are written. A question AliExpress did not answer changes nothing on the row.',
          'Only while no AliExpress account is connected does the office reader open the links in Chrome, as before.',
          'For a listing with no live supplier left, the same product is looked for by the listing\u2019s own photo, one listing every 15 minutes, best sellers first, again after 3 days.',
          'Alternatives are judged at <b>4.9 rating, 5,000 sold, 500 reviews</b>.',
          'Reading order: never-read links first (best sellers first), then gone or no-UK links every 2 hours, then every link once a day. <b>A link whose page could not be read steps to the very end</b> (26 December) and is tried again only when everything else is read \u2014 on 25 December four such pages had held 834 links back.',
          'If AliExpress shows a robot check the reader <b>stops</b> and waits for a person. We never route around a rate limit.',
          'Everything on the page is a box the reader presses; nothing is listed until a box is pressed, and pressing a lit box puts it away.'] },
        { h: 'Before you decide', items: [
          '<b>The rule is 10 days.</b> \u201cWill miss\u201d means past day 10, day 9 or later with no UK scan, in the UK with no courier on day 10 (or day 9 after 12:00), or not delivered by 20:00 on day 10.',
          'An order cancelled on eBay is <b>still counted</b> until its row in the book is painted yellow.'] }
      ],
      what: 'Where every parcel is, on the day it was ordered: left China, arrived in the UK, with the courier, out for delivery, delivered, refused.',
      who: 'Management, Ops Head, Team Lead, Order Processors, CS', source: 'The order books, tallied against eBay\u2019s own order list',
      flow: [
        { k: 'auto', t: 'Every 15 minutes the books are mirrored', d: 'Each account\u2019s day tabs are copied into the Engine \u2014 row colours included, because a colour carries meaning.' },
        { k: 'auto', t: 'The tracking is read every hour', d: 'A round each hour from 07:00 to 21:00 UK, until the parcel is delivered.' },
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

    { key: 'csShadow', label: 'eBay Live Customer Service', checked: '2 Jan 2027',
      detail: [
        { h: 'Judging a case before you answer', items: [
          '<b>Read the order first</b>, not the message: the tracking, the day it was bought, what it earned. The card carries all three.',
          '<b>Not received</b> \u2192 the courier decides the answer. Moving = wait, honestly dated. Courier <b>confirms</b> it lost = replacement or refund, in one message. Day 11 with no delivery is late, not yet lost.',
          '<b>Item not as described</b> \u2192 eBay funds nothing; the earning on the card is what the decision costs.',
          '<b>Damaged</b> \u2192 ask for a photo before promising anything; it is also the supplier evidence.',
          'A case the buyer escalated is on eBay\u2019s clock, not ours \u2014 at 00:01 UK the Engine asks eBay to step in only on not-received requests that Management or the Team Lead has queued.'] },
        { h: 'What is never done here', items: [
          'Never promise a date the tracking does not support. A missed promise turns a slow parcel into a defect.',
          'Never refund and replace for the same case without saying so plainly \u2014 that is paying twice.',
          'Never close a case by apology alone: the money question stays open until somebody answers it.',
          'Use the boxes on the case. <b>Replacement</b> puts a pink row in the order book. <b>Refund</b> files a row on the Midnight sheet and the RETURNS sheet, but <b>sends no money</b>: that needs approval and then Send.'] },
        { h: 'The overnight queue', rows: [
          ['Every 15 minutes', 'The office responder collects messages and drafts the replies.'],
          ['Between those', 'The Engine re-reads every account\u2019s inbox every 2 to 30 minutes, as eBay\u2019s allowance permits, and no faster than every 10 minutes between midnight and 06:00 UK.'],
          ['00:01 UK', 'Queued item-not-received requests are escalated to eBay once eBay opens the step-in. Later ones go at 01:01 to 05:01.'],
          ['Every draft', 'Passes the policy gate, the silence and thank-you guards and the says-delivered courier claim as it is written \u2014 not at a fixed hour.'],
          ['Thank-you rule', 'Three positions: off, <b>test</b>, on. It takes a message only when every word is a courtesy (120 characters at most, no question, no number, no picture), nothing real is open with that buyer on any item, there is no open eBay case, and the last message was one of our automatic ones or there was none. The reply is one fixed sentence: \u201cYou\u2019re very welcome.\u201d In <b>test</b> (from 26 December 2026) it only records what it would do: nothing is sent and no card is closed. Management switches it.'],
          ['Unfilled blanks', 'A reply that still has a blank from a saved wording, such as <b>[Amount]</b> or <b>{tracking}</b>, is refused at Approve and at Send, and the message names the blank. Fill it in or delete it. The same check runs on the CS desk\u2019s case replies and on the Tracking page\u2019s buyer messages. Tracking numbers in brackets, and brackets in the item\u2019s own title, are let through.'],
          ['Sending', 'A reply goes to eBay when you press Send. Approved <b>refunds</b> answer the screen at once and then run in the background, so check the box for the final result. Each is claimed first, so it is not sent twice.'] ] },
        { h: 'The kinds a message is sorted into', items: [
          'Where is my order \u00b7 proof of delivery \u00b7 fault \u00b7 damage \u00b7 wrong item \u00b7 not as described \u00b7 return \u00b7 cancel \u00b7 before the sale \u00b7 after the sale \u00b7 invoice \u00b7 feedback \u00b7 acknowledgement \u00b7 other.'] },
        { h: 'Rules nobody breaks', items: [
          'A <b>closed return is not a refund</b> \u2014 the order\u2019s own refund record is the truth.',
          'A case marked red as <b>not delivered</b> always carries a refund option. Only <b>Management or the Team Lead</b> can press it; it is never automatic.',
          'A row the sheet no longer says is approved is taken <b>out of Send</b> and marked disapproved.',
          'A row the buyer\u2019s own open case blocks is held out of Send and shown red.',
          'Refund and cancellation boxes show the <b>order earning</b> (sold minus eBay fees); accepted cancellations are painted orange.',
          'Courier-confirmed lost in transit gets the one message naming replacement or refund.'] },
        { h: 'Before you decide', items: [
          '<b>Buyer cancellations are decided by the Engine at UK midnight</b> (its live switch was on when read on 22 December): not yet ordered on AliExpress = accepted, with at most 2 a day per account; already ordered = declined and the buyer told. A request close to eBay\u2019s deadline is decided at once, even over the 2.',
          '<b>No refund leaves by itself.</b> A row approved on the Midnight sheet waits in the refund box, rebuilt every hour, until Management or the Team Lead presses Send.',
          '<b>Midnight Return Tasks has one tab a month.</b> New rows go on this month\u2019s tab (UK date). The refund box, the hourly check and the Approve / Disapprove boxes read <b>this month\u2019s tab and last month\u2019s</b>, and every answer is written on the tab the row is on. Before the 1st, copy the last tab, name it with the new month in capitals and empty its rows. Until that is done new rows go on last month\u2019s tab, and Management gets a bell once a day.',
          'A press of <b>Approve</b> or <b>Disapprove</b> is kept at once and written on the sheet after. If the sheet is busy the Engine tries again by itself, every two minutes even with the page closed, for up to 45 minutes. Nobody needs to press twice unless the row says so.'] }
      ],
      what: 'Every buyer message on every account, with the whole conversation, the reply the system would send, and the reply the team actually sent.',
      who: 'Management, Ops Head, Team Lead, CS \u2014 all of them in full', source: 'eBay\u2019s own messaging API, every account, every 2 to 30 minutes',
      flow: [
        { k: 'auto', t: 'Every 15 minutes every account\u2019s inbox is read', d: 'And the Engine\u2019s live watch re-reads all accounts in between, every 2 to 30 minutes as eBay\u2019s allowance permits.' },
        { k: 'auto', t: 'Each message is sorted into a kind', d: 'Where is my order \u00b7 proof of delivery \u00b7 fault \u00b7 damage \u00b7 wrong item \u00b7 not as described \u00b7 return \u00b7 cancel \u00b7 before the sale \u00b7 after the sale \u00b7 invoice \u00b7 feedback \u00b7 acknowledgement \u00b7 other.' },
        { k: 'auto', t: 'Two or three replies are drafted', d: 'In the house style of the team\u2019s own CS playbook. The system never sends one on its own unless a rule for that kind has been switched on.' },
        { k: 'person', t: 'You press Approve and send', d: 'One confirmation, then it goes through the Engine to eBay. Or <b>Ignore for now</b> \u2014 the case is set aside and comes back by itself when the conversation grows.' },
        { k: 'check', t: 'Is it a not-delivered case?', d: 'Those carry a refund option \u2014 only Management or the Team Lead can press it.',
          outs: [ { a: 'Courier confirms lost', b: 'the one message offering replacement or refund' }, { a: 'Buyer has an open case', b: 'held out of sending, in red' } ] },
        { k: 'auto', t: 'Every draft passes the guards', d: 'The policy gate, the silence and thank-you guards and the says-delivered courier claim run on each draft as it is written. The escalation to eBay is the one with an hour: 00:01 UK, on the requests a person queued.' }
      ],
      bullets: [
        { h: 'Rules the team never breaks', items: [
          'A <b>closed return is not a refund</b> \u2014 the order\u2019s own refund record is the truth.',
          'A case marked red as <b>not delivered</b> always gets a refund option, pressed by Management or the Team Lead, never automatically.',
          'A row the sheet no longer says is approved is taken <b>out of Send</b> and marked disapproved.' ] },
        { h: 'How the board reads', items: [
          'Kind \u2192 account \u2192 the cases, with the replies, each number opening its own list.',
          'Three charts \u2014 by day, by kind, how the team answers \u2014 and every bar is a filter.',
          'Refund and cancellation boxes show the <b>order earning</b> (sold minus eBay fees), and the month pills reconcile against the refunds ledger.' ] }
      ] },

    { key: 'orderProcessing', label: 'Order processing', checked: '22 Dec 2026',
      detail: [
        { h: 'The two totals \u2014 never mix them', rows: [
          ['At the top', 'Only <b>the orders that came on that day</b>, whenever they were bought. Answers: how much of this day\u2019s work is done, and what did it cost.'],
          ['In the table below', '<b>Everything bought on that day</b>, whatever day the order came \u2014 same day, 1, 5 or 10 days old. Answers: how much money left on this day.'],
          ['Why they differ', 'Old orders bought today are in the table and not at the top; this day\u2019s orders bought tomorrow are at the top and not in this day\u2019s table.'] ] },
        { h: 'Why an order was left', rows: [
          ['Orange', 'A cancel request is open on eBay, or the order is cancelled. <b>Do not buy it.</b>'],
          ['Yellow', 'Cancelled, painted yellow by the team in the sheet.'],
          ['Still to buy', 'The link is there and there is no cancel request. Nobody has bought it \u2014 this is the one to chase.'],
          ['No buying link', 'It cannot be started until Supplier sourcing adds a link.'],
          ['Not in the order sheet', 'eBay has the order and the day tab does not. Check that account\u2019s order sync before anything else.'],
          ['Half done', 'Cost or order number is written, not both. It is not counted as processed and its cost is not in the total.'],
          ['Buyer has not paid', 'eBay says the payment is pending. Do not buy yet.'] ] },
        { h: 'If a figure looks wrong', items: [
          'A cost far below normal per order usually means a cost was typed wrong or rows are missing, not that buying went well.',
          'An order you know was bought but shows as not processed: open its row in the sheet. One of the two cells is empty, or the order number is not on that order\u2019s own row.',
          '<b>Buying day not certain</b> is only for orders bought before 22:06 UK on 21 December 2026, when the buying time was not kept. They stand in their own column and are never added to a day\u2019s total.',
          'A past day <b>can</b> still change: a late purchase, a corrected cost or a cancellation is picked up.'] },
        { h: 'The clock', rows: [
          ['The order\u2019s day', 'The UK day it came in, as the day tabs hold it.'],
          ['The buying day', '<b>03:00 to 03:00 UK.</b> The second shift\u2019s work up to 03:00 counts on the day before. The page stays on the shift\u2019s day until then.'],
          ['Costs and order numbers', 'Read from today\u2019s and yesterday\u2019s tabs every 2 minutes (every 10 from 03:00 to 09:00), and from one older tab each time, in turn.'],
          ['Colours, new rows, links', 'The full copy of the books: the newest 3 days every 15 minutes, older days within the hour.'],
          ['eBay orders', 'Every 5 minutes.'],
          ['Chasing', 'An order older than one business day with no AliExpress order and no link sends a letter to the Order Processors and the Ops Head, and again each time the pile grows by ten.'] ] }
      ],
      what: 'One UK day of orders: which are bought on AliExpress, why the rest were left, and what was spent.',
      who: 'Management, Ops Head, Team Lead and every Order Processor', source: 'The day tabs of the order books, with eBay\u2019s order list behind them',
      flow: [
        { k: 'start', t: 'An order lands on eBay', d: 'It joins the UK day it came on.' },
        { k: 'check', t: 'Can it be bought?', d: 'A cancel request, no link, or an unpaid order stops it, and the account\u2019s box says which.',
          outs: [ { a: 'Nothing in the way', b: 'buy it' }, { a: 'Cancel request', b: 'orange, leave it' }, { a: 'No link', b: 'Supplier sourcing first' } ] },
        { k: 'person', t: 'A processor buys it on AliExpress', d: 'And writes two things on the row: the <b>AliExpress cost</b> and the <b>AliExpress order number</b>.' },
        { k: 'check', t: 'Are both written?', d: 'That is the whole test, and it has not changed since 12 October.',
          outs: [ { a: 'Both written', b: 'processed, and its cost joins the totals' }, { a: 'One of them', b: 'half done' }, { a: 'Neither', b: 'not processed' } ] },
        { k: 'auto', t: 'The buying day is kept', d: 'The first time both are seen, the order is stamped with its buying day. Correcting the cost later changes the amount, never the day.' },
        { k: 'person', t: 'You read the day', d: 'The top for this day\u2019s orders, the table for this day\u2019s spending. Press any number in the table to see its orders, with item, time bought, cost and AliExpress number.' }
      ],
      bullets: [
        { h: 'The rule', items: [
          '<b>Bought = the AliExpress cost AND the AliExpress order number are both on the row.</b> Nothing else counts as processed.',
          'The team\u2019s own sheet is read first and eBay\u2019s order list behind it.',
          'A cancelled order is out of every count of work, but if it was already bought its cost is real money and is in the totals, on its own line.' ] },
        { h: 'The money', items: [
          'Top right: order cost, cancelled orders already paid for, and the total of the two \u2014 for the orders that came that day.',
          'The table: every account against every order day, and the total spent on the day. It holds only what is written in the sheets.',
          'Everybody who can open the page sees all of it: costs, totals, eBay sales value and the buyer\u2019s name (owner, 22 December).' ] }
      ] },

    { key: 'adtoolListingRevisions', label: 'Listing update', checked: '26 Dec 2026',
      detail: [
        { h: 'Coming up, at the top of the page', rows: [
          ['What it shows', 'One count for each day and each type of revision, for seven UK days starting today, with what is waiting now before them and what falls later after them. Press a number, a day or a tile to see the listings behind it.'],
          ['Waiting now', 'Handed over by the portal, or given in a list, and not done yet.'],
          ['Campaign to build', 'A new listing with no pay-per-click ad yet: the agent builds its keyword campaign. Known one day ahead only: tomorrow\u2019s are the listings that went live today, which the portal hands over at 00:05.'],
          ['First revision, 72 hours', 'A new listing falls due 72 hours after 06:00 of its first morning.'],
          ['Second revision, 7 days', 'A new listing falls due 7 days after 06:00 of its first morning.'],
          ['Earlier, or not at all', 'The rules hand a listing over before its day when the \u00a35 of its stage is used up. A listing whose own campaign returns 5 or more is not handed over. One that ends, or is protected as a top seller, drops out.'],
          ['Reviews and resting titles', 'The 14-day review of a list revision, and the titles that come free after 30 days, are counted beside the revisions and never added into them.'],
          ['Sunday', 'Marked in red. It is not a working day: what falls due on it waits for Monday.'] ] },
        { h: 'The two parts', rows: [
          ['SQR campaign', 'The listing is revised with its keyword campaign from the search report: the rows of a list the owner marks <b>SQR</b>, the campaign built for a new listing at launch, and its second revision at 7 days.'],
          ['Smart', 'The listing is revised and kept in the campaign it is in: the rows of a list the owner marks <b>keep it</b>, and a new listing\u2019s first revision at 72 hours.'],
          ['How a row gets its part', 'On a list the campaign work the agent recorded says it: a keyword campaign built is SQR campaign, kept in the same campaign is Smart. Where no campaign work is on record, what was asked says it. A new listing goes by its hand-over.'],
          ['In each part', 'What was given and when, what was done, and what is next: for a list its review days and the day its titles come free; for a new listing its next due time.'],
          ['One listing, both parts', 'The find box takes an item id and shows every time the listing was given and every revision of it, whichever part it came by.'] ] },
        { h: 'What each word means', rows: [
          ['Given', 'The listing was on a list the owner sent, or the portal handed it over.'],
          ['Revised', 'eBay took a revision of the title, the description or both. The time is the time eBay took it.'],
          ['Not revised', 'It was given and nothing was changed. The reason is always written, as <b>Kind: the detail</b>.'],
          ['Waiting', 'Given, not started yet.'],
          ['Handed back, listing unchanged', 'New listings only: the agent handed the listing back to the rules without changing it, and said why. It is not counted as a revision.'],
          ['Closed, no revision', 'New listings only: the listing ended, or the rules moved it on, before a revision.'],
          ['First, second revision', 'Every revision of one listing in order of time, from the lists and from the 72-hour and 7-day hand-overs together.'],
          ['One row', 'One listing on one list. Two sends to the same listing inside one list are one row, and the row says so.'],
          ['New campaign, Same campaign', '<b>New campaign</b>: the listing was moved into a keyword (SQR) campaign of its own, and its old ads were taken out. <b>Same campaign</b>: it was kept where it was.'],
          ['Title rests until', 'A changed title is left alone for 30 days from the day of the revision.'],
          ['Review due', 'About 14 days after a revision the agent looks at the listing again. The page shows the day; whether the review was carried out is not on record here.'],
          ['What is next', 'For a listing from a list: its review day and the day its title comes free. For a new listing: where the rules hold it now, and its next due time.'],
          ['Time not recorded', 'A list run before 24 December 2026: the day it was given is known, the time is not, so no given-to-revised time is worked out for it.'] ] },
        { h: 'The clock', rows: [
          ['Today, yesterday, this month', 'UK days. Times on the page are UK time.'],
          ['A working day', 'Monday to Saturday. The monthly average does not count Sundays.'],
          ['Refresh', 'The page reads again every 5 minutes, and at once when Refresh is pressed.'],
          ['The agent\u2019s record', 'Written when a list is given and again when its work is finished, so a list given a minute ago is already on the page.'] ] },
        { h: 'If a figure looks wrong', items: [
          'Coming up is a forecast from the rules\u2019 own due times. A listing can come earlier (its \u00a35 used up), not at all (its own campaign returns 5 or more), or drop out (ended, or protected).',
          'A due time that has passed counts as today: the rules hand the listing over at their next pass, and it then moves to Waiting now.',
          'Campaigns to build show a dash for tomorrow: the portal is not handing new listings over, and the line under the table says why.',
          'A list shows fewer listings on record than were given: the same item id was in the list twice, or the agent has not written every row yet. The list\u2019s own row shows both numbers.',
          'Orders before and after a revision are a count and never a cause: price, season, stock and advertising moved in the same days.',
          'A revision missing from the latest 200 is under its list, under its day in the chart, or under its item id in the find box.',
          'Keyword campaigns built, on the SQR campaign part, counts those built from the lists, at a 7-day revision and at launch; the tile says each apart.',
          'A list older than 24 December 2026 was written from the agent\u2019s own log after the fact. Where the log does not say what was given and not done, the list says so.' ] }
      ],
      what: 'What is coming for revision and on which day; and the revision agent\u2019s track record in two parts, SQR campaign and Smart: every listing it was given, what it did and when, and why not when it did nothing.',
      who: 'Management and Ops Head', source: 'The agent\u2019s own record (two tables it writes through the sync key), and the PPC rules\u2019 hand-over record with its due times',
      flow: [
        { k: 'start', t: 'A list is given, or a new listing falls due', d: 'The owner sends item ids to the revision agent, marked <b>SQR</b> or <b>keep it</b>; or the portal hands a new listing over at launch, 72 hours or 7 days.' },
        { k: 'auto', t: 'It is written down at once', d: 'The list and every listing on it are on the page as <b>Waiting</b> before any work starts.' },
        { k: 'person', t: 'The agent does the work', d: 'Research, the proposal, the owner\u2019s go, the revision on eBay, and the campaign work that goes with it.' },
        { k: 'check', t: 'Was the listing changed?', d: 'Each listing ends in one of two states, never left blank.',
          outs: [ { a: 'Changed', b: 'Revised, with the time, the title before and after, and the campaign' }, { a: 'Not changed', b: 'Not revised, with the reason' } ] },
        { k: 'person', t: 'You read the page', d: 'Coming up at the top: what falls due on which day, by type. Then the record in two parts, SQR campaign and Smart: what was given, when, what was done, and what is next.' }
      ],
      bullets: [
        { h: 'The rules', items: [
          '<b>Nothing is dropped from a list quietly.</b> A listing given and not revised stays on the page with its reason.',
          '<b>The page forecasts; the rules decide.</b> A day in Coming up is the day the rules\u2019 own clock gives. The hand-over itself is made by the rules.',
          'The page only reads. It sends nothing to eBay and changes no ad, no campaign and no rule.',
          'Only the revision agent writes the record, through the sync key. Nobody edits it on the page.',
          'A revised title rests for 30 days; the page shows the day each one comes free.' ] },
        { h: 'Where it is', items: [
          'Advertising portal: under Management.',
          'Main portal: in the pinned pages of the management accounts.' ] }
      ] },

    { key: 'priceDesk', label: 'Price revision', checked: '2 Jan 2027',
      detail: [
        { h: 'Product history on every listing', rows: [
          ['The button', '<b>Product history</b> stands on every listing of every list here, the Profit &amp; ads tab included, and on the Profitability page. It opens the whole history under the row (owner, 2 Jan 2027). It shows to those who may open Product history: Management, Ops Head, Advertising Manager and Team Lead.'] ] },
        { h: 'Making the call on a row', items: [
          'A listing with no cost on the Main Sheet, on its orders or on its hunt is judged on supplier 1\u2019s <b>AliExpress price now</b> (28 December); before, it was the old price written inside the link. A product that is gone gives no cost.',
          '<b>Neutral negative</b> \u2192 the price itself is wrong. Revise or end; advertising cannot save it.',
          '<b>Neutral positive, with-ads negative</b> \u2192 with CPC at \u00a32 or more a unit the desk says <b>Ads too high</b>, an advertising decision. With CPC under \u00a32 a unit it says <b>Raise price</b>.',
          '<b>Cost moved into red or critical</b> \u2192 check Supplier sourcing for a cheaper live supplier before revising the price.',
          '<b>Locked by a sale event</b> \u2192 eBay will refuse the revision; take it out of the event in Seller Hub first.',
          'Every verdict settles the item\u2019s open supplier alert, so do not also clear that by hand.'] },
        { h: 'The cost-move tiers', rows: [
          ['Under 10p', 'Noise \u2014 listed, not queued.'], ['Low', '10p'], ['Moderate', '20p'],
          ['Serious', '30p'], ['Red', '50p'], ['Critical', '\u00a31'] ] },
        { h: 'The three readings, and why they exist', items: [
          '<b>Neutral</b> \u2014 not a penny of advertising in the sum. If a listing cannot earn at its own price, no amount of advertising fixes it.',
          '<b>With ads</b> \u2014 the last <b>14 days</b> of advertising divided across the units sold. This is what the listing really earns today.',
          'Every listing is judged at <b>the price buyers actually paid</b>, after discounts and promotions \u2014 not the price on the listing.',
          'Whether to run CPC on it afterwards is a separate decision, and the owner\u2019s.'] },
        { h: 'What a verdict does', items: [
          '<b>Revise</b> raises a task for the item\u2019s lister (1 to 14 days, 2 by default). <b>End listing</b> raises a high-priority task for the Team Lead. Keep, Done and Flag are only recorded.',
          'It <b>settles that item\u2019s open supplier alert</b>, so the same problem is not reported twice.',
          'A <b>Team Lead</b> works the desk with every earning stripped server-side \u2014 the profit columns and the calculator come off the screen rather than filling with dashes.'] },
        { h: 'Before you decide', items: [
          'The target is <b>\u00a31.50 a unit</b> when the AliExpress cost is under \u00a35, <b>\u00a32</b> from \u00a35 to \u00a310 and <b>\u00a33</b> above, or 15% of the price buyers paid, whichever is higher.'] }
      ],
      what: 'Every live listing judged three ways against the minimum profit: with no advertising, with the last 14 days\u2019 advertising per unit, and with a flat \u00a32.00 of advertising a unit (the reading the page opens on). For Management, each listing also carries its profit-per-order-after-ads line, and the item card opens with that graph (see Profit after ads).',
      who: 'Management, Ops Head, Pricing \u2014 and a Team Lead, with every earning stripped',
      source: 'One Engine read that judges every active listing at the price buyers actually paid',
      flow: [
        { k: 'auto', t: 'Every active listing is judged at its real selling price', d: 'Not the price on the listing \u2014 the price buyers actually paid, after discounts and promotions.' },
        { k: 'check', t: 'Which of the three readings are you on?', d: 'The page opens on Default ads. The three answer different questions and must never be mixed.',
          outs: [ { a: 'Neutral', b: 'no advertising in it at all \u2014 does the price itself earn enough?' }, { a: 'With ads', b: 'the last 14 days\u2019 advertising charged per unit' }, { a: 'Default ads', b: 'a flat \u00a32.00 of advertising charged on every unit \u2014 the reading a revision is decided from' } ] },
        { k: 'auto', t: 'The supplier\u2019s cost moves are tiered', d: 'Under 10p \u00b7 low 10p \u00b7 moderate 20p \u00b7 serious 30p \u00b7 red 50p \u00b7 critical \u00a31. The tier decides what gets looked at first, not what happens to it.' },
        { k: 'person', t: 'You give one of five verdicts', d: '<b>Revise price</b>, <b>Keep</b>, <b>End listing</b>, <b>Done</b> or <b>Flag for management</b>. Nothing on this page changes a price by itself.' },
        { k: 'auto', t: 'Revise and End listing become tasks', d: 'Keep, Done and Flag are only recorded. Every verdict also settles that item\u2019s open supplier alert, so the same problem is not reported twice.' },
        { k: 'stop', t: 'Whether to run advertising on it is a separate decision', d: 'The neutral view answers only whether the price stands on its own. Running CPC on top of it is the owner\u2019s call afterwards.' }
      ],
      bullets: [
        { h: 'The three readings, and why', items: [
          '<b>Neutral</b> \u2014 not a penny of advertising in the sum. If a listing cannot earn at its own price, no amount of advertising fixes it.',
          '<b>With ads</b> \u2014 the last <b>14 days</b> of advertising divided across the units sold. This is what the listing really earns today.' ] },
        { h: 'The cost-move tiers', items: [
          'Under 10p \u00b7 <b>low</b> 10p \u00b7 <b>moderate</b> 20p \u00b7 <b>serious</b> 30p \u00b7 <b>red</b> 50p \u00b7 <b>critical</b> \u00a31.',
          'A tier is a queue, not a verdict \u2014 a person still decides.' ] },
        { h: 'Who sees what', items: [
          'Per-unit profit sits on every row for Management, Ops Head and Pricing. Only <b>Management and the Ops Head</b> get the decision buttons; everybody else can only flag a row for management.',
          'A <b>Team Lead</b> works the desk too \u2014 which listings to revise, what to list them at, what sold, which supplier costs moved \u2014 but the Engine strips every earning before it sends the page, and the profit columns and the calculator come off the screen rather than filling with dashes.' ] }
      ] },

    { key: 'soldRoas', label: 'Sold listings ROAS', checked: '2 Jan 2027',
      detail: [
        { h: 'What each figure is', rows: [
          ['A listing is here when', 'At least one item of it sold in the days picked, through an ad or not, by UK day from the order book.'],
          ['ROAS that day', 'Sales eBay credits to its ads \u00f7 what those ads cost <b>with the 20% VAT eBay adds</b>: \u00a31 of ads is \u00a31.20 (the owner\u2019s word, 31 Dec 2026). Click ads and General together, in those days only.'],
          ['Each order\u2019s own figures', 'What the buyer paid, the fee eBay really charged on that order, and the AliExpress cost typed in the order book when it was bought (the owner\u2019s word, 31 Dec 2026: \u201cpick the paid cost; no gap in this data\u201d). Profit before ads = 0.8 \u00d7 (sold \u2212 eBay fee \u2212 cost) for each order.'],
          ['Only processed orders', '<b>Processed = bought on AliExpress</b> (the owner\u2019s word, 31 Dec 2026). An order that was not processed brings in no sale, no cost and no refund: it is counted beside the figures with its reason.'],
          ['What the sheet\u2019s colours mean', '<b>Yellow</b> = the team cancelled the order. <b>Orange</b> = the system accepted the cancellation on eBay. <b>Pink</b> = a replacement still to be bought; the row goes white once it is. Peach, light blue and green speak of tracking only. A yellow row that was bought all the same counts as processed.'],
          ['Why an order was left out', 'Not bought yet \u00b7 Not in the order sheet yet \u00b7 Cancelled, yellow \u00b7 Cancelled, orange \u00b7 Cancelled on eBay with no colour \u00b7 Buyer asked to cancel \u00b7 Refunded before it was bought.'],
          ['Replacements', 'A replacement that was bought is a second AliExpress cost on its first order, on that order\u2019s own day.'],
          ['Bought, then cancelled', 'The AliExpress cost stays, the sale does not: the buyer has the money back and eBay its fee.'],
          ['Cost not typed yet', 'A bought order whose cost is not typed takes the last price paid for that same item over the 30 days before, its own option first, until it is (the book is read every two minutes).'],
          ['Fee not posted yet', 'eBay posts an order\u2019s fee within the hour. Until then the order takes that listing\u2019s own fee share. Counted as well.'],
          ['No paid cost anywhere', 'Never bought before and no cost on any record: the calculator\u2019s cost if there is one, else the item\u2019s profit is not known and is counted, never guessed.'],
          ['Accounts left out', '<b>Yaseen Bhai and Rabia Masood</b> (the owner\u2019s word, 31 Dec 2026: \u201cleave them out\u201d). They are worked by hand: Yaseen Bhai has no order book in the portal and Rabia Masood only part of one, so what they pay is not on record. Their sales and their ads are out of the box and of this page until it is; the Overview\u2019s six tiles still count them.'],
          ['Break-even ROAS', 'The sales of those days \u00f7 their profit before ads, from the orders themselves.'],
          ['Target ROAS', 'The same sum with the calculator\u2019s target taken off the profit first.'],
          ['ROAS 30 days', 'The steadier reading, beside the single day, with VAT in as well.'],
          ['True profit', 'The profit before ads of every order \u2212 refunds \u2212 the ads of those days with their VAT.'],
          ['Refunds', 'Read from the order book, on the day of the sale, so an old day can still fall when a late refund is paid. An item refunded in full and never bought from the supplier earns nothing, and nothing more is taken off.'],
          ['Why it reads lower than Sales analysis', 'The calculator and Sales analysis claim the VAT on ads back from HMRC. On this page and in the box it is a full cost. The six tiles, the Product history graph and the ad rules are unchanged: ads without VAT there.'] ] },
        { h: 'Where a listing stands', rows: [
          ['Below break-even', 'Its ads cost more than their sales earned. It can still keep money when other items sold without an ad.'],
          ['Above break-even, under target', 'Its ads pay, but not the calculator\u2019s target.'],
          ['At or above target', 'Its ads pay and keep the target.'],
          ['Sold without ad spend', 'It sold and spent nothing on ads in those days.'],
          ['Cost missing', 'No paid cost on record anywhere: its ROAS shows, no break-even. Its ads are in the totals, its profit is not known.'] ] },
        { h: 'The box at the top', items: [
          'One true ROAS: all ad sales \u00f7 all ads with VAT, against one break-even ROAS for the mix that sold.',
          'Everything is inside the four figures: product cost, eBay fees, VAT, refunds, and every ad, also those on listings that sold nothing.',
          '<b>The full picture</b> opens under the figures: one average item on the graph (profit before ads, falling \u00a31 for every \u00a31 of ads; blue = ads of the listings that sold, ring = all ads) and every cost in pounds beside it, adding up to the box\u2019s own totals.',
          '<b>Real, or still waiting</b> in the full picture counts the items on the cost really paid, the replacements and the cancelled orders inside that cost, the orders on eBay\u2019s own fee and those whose fee is not posted yet.',
          '<b>Update now</b>, the square button on the box, reads new orders from eBay and the costs typed in the order sheets at once, then draws the figures again. It takes up to a minute. A feed read under 45 seconds before is not read twice.',
          'The line under the figures counts <b>orders</b> and closes on the orders clock of the Business overview: orders came = bought + not bought + the accounts left out. The clock does not count an order eBay has already cancelled; the box names those.',
          'Ten click boxes above the graph pick the days: Today, Yesterday, 3, 4, 5, 6 and 7 days, 2, 3 and 4 weeks. A count of days is that many finished days ending yesterday; the dates stand beside the boxes.',
          'How fresh: orders every 5 minutes, typed costs every 2, ad spend every 2 to 5, eBay\u2019s fees and refunds hourly. Today\u2019s reading is kept two minutes, a finished day\u2019s ten. The calculator reading (target, 30-day ROAS) shows its last copy at once and a new one is read behind it.',
          'Checked against eBay\u2019s own ledger for 28 Dec 2026, six accounts: 277 orders and 298 items the same; General fees the same to the penny; click spend with VAT within 0.1% on two days and 0.9% on the third; a sale with no ad charge carries none.'] }
      ],
      what: 'Every listing that sold in the days you pick, with its own ROAS for those days against the ROAS it needs to make money.',
      who: 'Management only (the owner\u2019s word, 30 and 31 Dec 2026). The Engine refuses every other role.',
      source: 'Every order\u2019s own figures (sold, eBay\u2019s fee, the AliExpress cost paid), eBay\u2019s ad spend and ad sales by day, and the calculator reading for the target',
      flow: [
        { k: 'person', t: 'You pick the days and the account', d: 'It opens on today. Today refreshes every five minutes.' },
        { k: 'auto', t: 'Every order of those days is read', d: 'What the buyer paid, eBay\u2019s fee and the cost paid, order by order; ad spend and ad sales from the same figures as the Overview\u2019s tiles.' },
        { k: 'check', t: 'Is its ROAS above its own break-even?', d: 'Each listing is judged on what its own orders sold for and cost.',
          outs: [ { a: 'Below', b: 'Red: its ads lost money' }, { a: 'Above', b: 'Amber under target, green from target' } ] },
        { k: 'human', t: 'Management decides', d: '\u201cOpen its graph\u201d shows the full reading. Nothing here changes an ad, a price or a campaign.' }
      ],
      bullets: [
        { h: 'How to use it', items: [
          'It opens on the biggest loss first. Press a coloured count to see one group only.',
          'One day is a small sample: compare it with the 30-day ROAS before acting.',
          'eBay credits some ad sales late, so today\u2019s ROAS can rise tomorrow.'] }
      ] },

    { key: 'profitAds', label: 'Profit after ads', checked: '2 Jan 2027',
      detail: [
        { h: 'How the page is laid out', rows: [
          ['The boxes first', 'The group boxes, the launch boxes, the accounts and the search stand at the top. They drive everything under them.'],
          ['Two drop-downs', '<b>Losses month by month</b> and <b>Who makes the ad money, who loses it</b>. Both are closed until pressed, and are read only then.'],
          ['Each listing', 'Two buttons on its row: <b>Graph</b> opens its own ad graph, <b>Product history</b> opens its full history, both under the row.'] ] },
        { h: 'Losses month by month', rows: [
          ['The question it answers', 'Of every \u00a31 the good listings made, how much did the losing ones lose? The large figure says it for the last finished month, beside the month before.'],
          ['A column', 'Its height is what the good listings made. The hatched red part was lost by listings that <b>sold and still lost money</b>, the hatched amber part by listings whose <b>ads spent and sold nothing</b>, and the solid green part is what stayed. Under the \u00a30 line = the losers lost more than the good ones made.'],
          ['A press on a column', 'Names the ten listings that lost the most in it, with what each lost, sold and spent on ads. <b>Weeks</b> shows the same week by week; an account box at the top shows that account alone.'],
          ['How a loss is worked', 'The orders\u2019 own money: 0.8 \u00d7 (sold \u2212 eBay fee \u2212 AliExpress cost paid) \u2212 refunds \u2212 every ad with its 20% VAT, as on Sold listings ROAS. Kept by the others \u2212 Lost = the true profit left.'],
          ['All the figures', 'A closed box under the list: every period in a table, each finished one against the one before. A period that is not whole is pale and is never compared.'],
          ['The periods', 'A month from the 1st to its last day, a week Monday to Sunday, by UK day. The running one stops at yesterday. Ad spend is on record from 13 Aug 2026, so August starts there.'],
          ['Accounts left out', 'Yaseen Bhai and Rabia Masood, until what they pay AliExpress is on record.'],
          ['How fresh', 'The running period is read again every 30 minutes, one that ended in the last 45 days every 3 hours, an older one every 2 days. A late refund can still move it.'],
          ['Against the boxes above', 'The boxes, the second graph and the list use the calculator\u2019s profit over the last 30 days with ads before VAT, so their total is not the same figure.'] ] },
        { h: 'The launch boxes', rows: [
          ['What they show', 'The group picked (it opens on Losing money after ads), split by days since launch: <b>1 week, 2 weeks, 3 weeks, 1 month, 2 months, 3 months, over 3 months</b>. Each has the number of listings, the money lost or kept, and the ad spend. They add up to the group.'],
          ['A click', 'Shows only that box\u2019s listings, in the list and on the second graph. Every listing carries its launch date and age.'],
          ['Launch date', 'eBay\u2019s own start date; \u201cFirst seen\u201d means eBay gave none and it is the day the portal first saw the listing.'] ] },
        { h: 'Who makes the ad money, who loses it', rows: [
          ['The curve', 'Every live listing that spent on ads in the 30 days stands in one line, the best earner first, and the curve adds up what each kept or lost after ads. It climbs to what the good ones made, then comes down through the losers to what is left.'],
          ['The bar over it', 'The ad money itself: how much went to listings that keep money, how much to listings that lose it.'],
          ['The boxes under it', '<b>10 and 50 that lose most</b>, <b>ads spent, nothing sold</b>, <b>all that lose</b>, <b>10 and 50 best</b>. A press marks that stretch on the curve in gold and lists it, biggest first. Refunds are named when a product has 20 or more orders and 10% or more refunded.'],
          ['Cost missing', 'A listing with no cost on record is counted under the graph, never drawn at \u00a30.'] ] },
        { h: 'The graph, for one listing', rows: [
          ['The line', 'Starts at the listing\u2019s <b>profit for one order before ads</b> and falls <b>\u00a31 for every \u00a31 of ads</b> spent to win one order. Where it meets \u00a30 is break-even; past it the line is red.'],
          ['The rule', 'The most a listing can spend on ads for one order is the profit it makes before ads.'],
          ['Profit before ads', 'The company calculator\u2019s Actual profit with no advert: the price buyers paid over 30 days (the list price when nothing sold), eBay\u2019s banded fees with VAT, the AliExpress cost (what the last 30 days\u2019 orders of that listing really cost a unit; with none bought in 30 days, the Main Sheet\u2019s cost, then older orders, the hunt, the supplier link), VAT settled the calculator\u2019s way. <b>No cost on record = no line</b>; nothing is guessed.'],
          ['The marks', 'What its ads really cost for one order over 30 finished days: <b>click ads (CPC)</b> = click spend \u00f7 the orders eBay credits to them; <b>General</b> = its fee \u00f7 its orders; <b>all orders</b> = all ad cost \u00f7 all items sold. A small ring shows the last 7 days.'],
          ['96p in the pound', 'A General fee takes 96p off Actual profit for each \u00a31, the way the calculator settles VAT. Click charges take the full \u00a31.'],
          ['The target line', 'The calculator\u2019s target for that cost: \u00a31.50 under \u00a35 of cost, \u00a32 to \u00a310, \u00a33 above, or 15% of the price when that is more.'],
          ['The window', 'The 30 days ending on the last day eBay\u2019s ad report has published. Today is never in it.'] ] },
        { h: 'The ROAS box, beside the graph', rows: [
          ['What it holds', 'Only ROAS, in one highlighted box (the owner\u2019s word, 30 Dec 2026: no breakdown, no calculator lines): <b>break-even ROAS</b>, <b>target ROAS</b>, <b>current ROAS</b> (the 30 days), <b>all time</b>, <b>last 7 days</b>, <b>last 3 days</b>, each with the ad spend and ad sales under it.'],
          ['ROAS', 'Sales eBay credits to the listing\u2019s ads \u00f7 what those ads cost, click ads and General together, the way Product history counts it. No ad spend in a window shows a dash.'],
          ['Break-even ROAS', 'The price buyers pay \u00f7 the profit for one order before ads. Under it an ad order loses money.'],
          ['Target ROAS', 'The price buyers pay \u00f7 (profit before ads \u2212 the calculator\u2019s target). From it an ad order also keeps the target. Not shown when one order earns no more than the target.'],
          ['Colours', 'Red under break-even, amber between break-even and target, green at or above target.'],
          ['The windows', 'All end on the last day eBay\u2019s ad report has published. All time is every day the portal holds for that listing.'] ] },
        { h: 'What each verdict means', rows: [
          ['Losing before any advert', 'Profit before ads is \u00a30 or less. No ad setting can fix it: the price or the cost has to change. The price that reaches the target is named.'],
          ['Losing on click ads', 'A click-ad order costs more than one order earns. The box says to take it out of CPC and what General would keep.'],
          ['Click ads are not paying', 'Clicks spent more than one order earns and brought no order.'],
          ['Click ads: too early to say', 'Clicks spent less than one order earns, with no order from them yet.'],
          ['CPC / General makes money, under target', 'The order still pays, under the calculator\u2019s target.'],
          ['Worth running: keep in CPC / keep in General', 'After its ads an order keeps at least the target (within 5p).'],
          ['Spending with no sale', 'Ad spend in the 30 days and nothing sold.'],
          ['Leaving CPC', 'The wording follows PPC Rule 14: under \u00a315 to General Dynamic, \u00a315 and over to General at 10%.'] ] },
        { h: 'Where it shows', rows: [
          ['Opens by itself', 'This page; <b>Product history</b>; the product box of the <b>Ads command centre</b> and of the <b>Morning, Evening and All day Peak</b> pages; the <b>Price revision</b> item card.'],
          ['One line beside the product', 'Every advertising page that lists products, All Account Listings, Traffic, Potential CPC, the Price revision lists, Profitability, Marketing strategy, Item risk, Listing decisions and the Revision desk. A press opens the full graph.'],
          ['Not shown', 'Pages with no keep-or-stop decision on a live listing: orders, tracking, customer service, hunting and local hunting (the product is not listed yet), sourcing, staff, VAT, the connections and the library.'] ] }
      ],
      what: 'The owner\u2019s profit-per-order-after-ads graph for every live listing, with one ROAS box beside it (break-even, target, current, all time, 7 days, 3 days) and one sentence written for that listing: is it still worth running, and in CPC, in General or neither.',
      who: 'Management only (the owner\u2019s word, 30 Dec 2026). The Engine refuses every other role, and no other role sees the box or the line anywhere.',
      source: 'The Price revision desk\u2019s calculator reading, eBay\u2019s ad report by day, the Sales Analysis days and the campaign membership of each listing',
      flow: [
        { k: 'auto', t: 'Every live listing is read together', d: 'Price paid, cost, fees, 30 days of orders, click spend and General fee, ad spend and ad sales over 3 days, 7 days and all time, and where its ads sit. Kept for 8 minutes; after that the last copy (up to an hour old) shows at once while a new one is read behind it.' },
        { k: 'check', t: 'Is a cost on record?', d: 'What the last 30 days\u2019 orders really cost (the owner\u2019s word, 31 Dec 2026: the paid cost), else the Main Sheet, else older orders, the hunt\u2019s source price, the supplier link.',
          outs: [ { a: 'No', b: 'Cost missing: no line is drawn' }, { a: 'Yes', b: 'The line is drawn from its profit before ads' } ] },
        { k: 'check', t: 'Does an order still pay after its ads?', d: 'Each mark sits on the line at what the ads cost for one order.',
          outs: [ { a: 'Above \u00a30', b: 'It pays; at or above the target = worth running' }, { a: 'Below \u00a30', b: 'It loses on every such order' } ] },
        { k: 'human', t: 'Management decides', d: 'The sentence is advice. Nothing here pauses, moves or prices anything.' }
      ],
      bullets: [
        { h: 'How to use it', items: [
          'The page opens on <b>Losing money after ads</b>, the biggest 30-day loss first. Press a row for its full graph.',
          'Move the pointer along a graph: it reads what an order keeps at that much ads.',
          'A click ad is never ended from here or anywhere: stopped means paused.' ] }
      ] },

    { key: 'aliConnect', label: 'AliExpress connection', checked: '29 Dec 2026',
      what: 'The portal\u2019s own door to AliExpress, through the company\u2019s approved AliExpress app. The App Secret is stored once, each buying account is authorised once every 60 days, and a test box reads one product and one order.',
      who: 'Management', source: 'AliExpress Open Platform, read live',
      flow: [
        { k: 'person', t: 'The App Secret is stored once', d: 'Copied from the app\u2019s App Overview page into step 1. AliExpress is asked whether the secret belongs to the AppKey before anything is kept.' },
        { k: 'person', t: 'An AliExpress buying account is connected', d: 'Give it a name and press Connect. AliExpress opens; sign in with that buying account and press Authorise. AliExpress sends you back and the portal keeps the permission.' },
        { k: 'check', t: 'Is the code from your own press?', d: 'A code is taken only from the person who pressed Connect, within 30 minutes.',
          outs: [ { a: 'Yes', b: 'the account stands as Working, with its last day' }, { a: 'No', b: 'nothing is kept; press Connect again' } ] },
        { k: 'auto', t: 'The connection is renewed', d: 'Once an hour the Engine looks; a permission with under 6 days left is renewed by itself.' },
        { k: 'auto', t: 'Management is told in time', d: 'AliExpress ends every authorisation 60 days after the day it was given. A notice goes out 7 days before and on the last day, and when AliExpress refuses a renewal three times in a row.' },
        { k: 'person', t: 'Connect again', d: 'One press on that account\u2019s row starts its next 60 days.' }
      ],
      bullets: [
        { h: 'What it may do', items: [
          '<b>Everything that runs by itself only reads</b>: a product, its delivery to the UK, an order, its tracking. Nothing is ever paid, changed or cancelled from here.',
          '<b>One order at a time can be placed by hand, unpaid</b> (29 December, see below). No job and no button does it by itself.',
          'An order can be read only through the AliExpress account that <b>placed</b> it, so every account the team buys with has to be connected.',
          'The App Secret and the permissions are stored <b>sealed</b> in the Engine\u2019s own settings table. They are in no backup and no page shows them.',
          '<b>Remove</b> deletes the permission from the portal; the AliExpress account itself is not touched.' ] },
        { h: 'Orders placed by hand, Method 1 (29 December)', items: [
          'For the eBay orders and rows the owner names: the customer\u2019s product and one model car go into one AliExpress order, so the \u00a31.99 delivery is shared by price. Management only, one order a press.',
          '<b>Plan</b> reads eBay, the order book row, the product and the car, and shows customer, option, quantity, price and expected total. It orders nothing.',
          'It refuses when: the row is filled or is not the row named; the eBay order is unpaid, cancelled, dispatched or has more than one line; a part of the address is missing; an option is not chosen or not in stock; the product comes to \u00a38 or more; the car is under \u00a370; the basket is over \u00a3134.50.',
          'The car must be of the kind that charges <b>Shipping: \u00a31.99</b> whatever the basket holds. A car that ships free from \u00a38 is tied to the product: the two must then be paid together and run out in 15 minutes. The portal\u2019s own reading tells them apart (29 December, proven on four orders): the tied kind names a free-from amount, the right kind names none. A plan refuses the tied kind by that reading. A person still says <b>car_tag</b> for an order planned by hand; a marked test order with the tied kind may be placed unpaid and is never called safe to pay.',
          '<b>Place</b> reads all of it again and orders only if nothing moved, within 30 minutes of the plan. The order is <b>unpaid</b>; the owner pays the customer\u2019s order on AliExpress and leaves the car\u2019s to run out.',
          '<b>Check</b> says which number is the customer\u2019s, its postage, and whether it may be paid. No postage, a different total, or both products in one order means: do not pay.',
          '<b>Alone</b> (29 December): on the owner\u2019s word for that order the product goes by itself, with no car and its own full postage (\u00a31.99, free from \u00a38). Every other check is the same: unpaid, once only, and another total than planned means look before paying.',
          'The order\u2019s row is looked for on the order book tab of its <b>UK day</b>. An order that is not in the book yet cannot be placed.',
          'One eBay order can be placed once. If AliExpress\u2019s answer is lost, the order is locked until a person has looked under To pay on AliExpress.',
          '<b>Without a browser</b> (29 December): the owner\u2019s PC may call plan, place, check, settle and one product reading through the Engine\u2019s order door (<b>aeDoor</b>, <b>scripts/aedoor.js</b>). The door has a key of its own that is made on that PC and stays there; Management hands the Engine only its SHA-256 (<b>aeDoorKeySet</b>, or off: true to shut the door). It opens nothing else, every check above is the same, and it cannot pay.',
          '<b>The filler pool</b> (29 December): the list of cars the Engine itself has read as the right kind: Choice, \u00a31.99 whatever the basket holds, \u00a370 to \u00a3124.50, in stock. <b>fill_add</b> reads up to 8 products and keeps only those; <b>find</b> names look-alikes of a photo to read next; <b>fill_list</b> shows the pool, <b>fill_drop</b> takes one out. A car that reads otherwise when an order is planned is set aside with the reason, and the next one is taken.',
          '<b>The batch</b> (29 December): up to 6 eBay orders in one call through the order door, three side by side. Each takes the least recently used car of the pool, and the option is taken from the buyer\u2019s own words only when every word names exactly one option; otherwise the order stops and a person chooses. It plans only, unless <b>place: true</b> is said; then each order is placed once, unpaid, by the same Plan and Place as above. <b>checks</b> reads up to 12 orders back and lists the customers\u2019 numbers that may be paid. No clock calls the batch: an order is placed only when a person, or the owner\u2019s PC through the order door, says so.',
          '<b>The day\u2019s orders, in shadow</b> (30 December): <b>todo</b> lists the orders the books call unbought (no cost, no AliExpress number, not cancelled, not dispatched), oldest first, with what the door has done to each; no buyer\u2019s name or address. <b>scripts/aedoor.js shadow</b> feeds that list to the batch six at a time and prints one line an order: ready with its total, or why a person is needed. It orders nothing unless <b>--place</b> is said.',
          '<b>How the batch finds the option</b> (30 December, after the first shadow run stopped 29 of 62 orders here), in this order: the option named in the call; the only option there is; <b>learned</b>: what was ordered or taught before for this eBay listing and these buyer\u2019s words; <b>exact</b>: every word and nothing else, where 15Pro and 15 Pro, Lights and Light, Grey and Gray count as the same; <b>close</b>: the one option that holds every word with the fewest more (Green against Dark Green). A close match is shown as <b>check</b> and never ordered by the batch: the team orders it by hand, or a person teaches it once with <b>teach</b> (order and option), and it is known from then on. Every order placed, by hand or in a batch, is remembered the same way.',
          '<b>The city AliExpress accepts</b> (30 December: 5 of 20 orders were refused with \u201cPlease enter a City\u201d): AliExpress keeps its own list in three steps, nation, city, town, and takes only a name of the middle step as the city (West Yorkshire, Aberdeenshire, London; not Humberside or Middlesex, and not a town). The portal reads that list from AliExpress (kept a week) and sends, in AliExpress\u2019s own spelling: eBay\u2019s county if it is a city on the list; else the one city the buyer\u2019s town lies in (a town that lies in two is not guessed); else AliExpress\u2019s own \u201cOther\u201d, with town and county written in the second address line. If none of these exists the order stops for a person. The order door\u2019s <b>places</b> shows the list.',
          '<b>Any doubt about the option goes to the team</b> (30 December, the owner\u2019s word): a batch orders an option only when a person named it, a person taught it, there is one option and eBay shows no choice (or the same words), or the buyer\u2019s words are that option\u2019s words exactly. A closest match, or one supplier option under other words than the buyer chose, is shown as <b>check</b> and is never ordered by the batch, whatever the call says: the team orders it by hand, or a person teaches it once.',
          '<b>The audit</b>: after every placing and before anything is paid, <b>audit</b> reads again what was sent for each order beside what eBay holds that minute and what AliExpress holds: the option against the buyer\u2019s words, name, street, postcode, phone, town, the city against AliExpress\u2019s list, the product and the number of pieces. Its answer carries yes and no, the city and the option, never a name or a street. An order with a no is not paid.',
          '<b>The standing shadow</b> (30 December, the owner: \u201ccomplete your system development and put it under shadow\u201d): every ten minutes the Engine itself takes the open orders of the books, plans up to six it has not read in the last hour, and keeps what it found: <b>ready</b> with its total, <b>check</b> (an option for the team), or the reason a person is needed. <b>It cannot order</b>: the round asks for plans only and holds no placing call; going live is a later change the owner asks for, not a switch here. The order door\u2019s <b>shadow_status</b> shows it (scripts/aedoor.js status), <b>shadow_switch</b> turns the rounds off and on, <b>shadow_round</b> runs one by hand.',
          '<b>The book after payment</b> (30 December, for the owner\u2019s one-day live test on one account): <b>book</b> writes the customer\u2019s AliExpress order number and what it cost into the order\u2019s own row of the order book, as the processors do by hand, and only when AliExpress shows that order as paid. Empty cells only, guarded by the eBay order number in that row; a row somebody filled is left; the car\u2019s number is never written.',
          '<b>A cancellation on eBay</b> (the owner\u2019s word, 30 December): an order with a cancellation asked for or done on eBay is left, at planning and again at placing, and is never bought again by the recheck.',
          '<b>The recheck</b> (30 December, a report: it orders and cancels nothing): the orders of the last seven days that the books call bought and that have no tracking, each beside what AliExpress holds for its order number. <b>leave</b> = a cancellation on eBay; <b>again</b> = AliExpress ended the order (ran out unpaid, cancelled, closed); <b>late</b> = paid, not sent, three days or more without tracking; <b>wait</b>, <b>unpaid</b>, <b>shipped</b>, <b>done</b>; <b>unread</b> = no order number in the book, or the connected AliExpress account does not hold that order (an order the team bought on another AliExpress account can be read only once that account is connected). scripts/aedoor.js recheck.',
          'In a batch a dead first supplier link gives way to the next of the three that is on sale, and an address eBay gives no county for goes with its town as the city. A plan by hand keeps to the first link and asks a person for the county.',
          'A product that comes to \u00a38 or more needs no car: the batch plans it by itself, and only when its postage is then nothing. One that would carry its own \u00a31.99 is left to a person.',
          'What was read on 29 and 30 December: an unpaid car order does not hold the car\u2019s stock, so one car serves many orders; the customer\u2019s order can be paid for 120 minutes (some for 12 days), so orders are placed shortly before the owner pays, never hours ahead; the seller decides the \u00a31.99, and a shop can change to free shipping overnight, which is why every plan reads the car again.',
          '<b>The finder round</b> (29 December, owner: keep finding the \u00a31.99 items all night and all day; the \u00a370 minimum stays): every ten minutes the Engine searches AliExpress for new cars, by the search words given through the door (<b>fill_words</b>), one page of one of them a round, or else by the photo of a car already in the pool. It reads up to six candidates a round and keeps only the right kind; one read as unfit is not read again for ten days. Each round also reads the oldest reading of the pool again, so a car that changed is set aside and one that is right again comes back. From 300 fit cars it stops searching and only keeps the readings fresh. It orders nothing. <b>fill_status</b> says what the last round did; <b>fill_round</b> runs one by hand.',
          'A county that eBay writes as <b>Co.</b> is sent as County, because AliExpress refuses the short form.' ] },
        { h: 'Where its data stands in the portal', items: [
          '<b>Beside every AliExpress product link, on every page</b>: the price now (lowest to highest option), the delivery charge and days to the UK, or in red \u201csold out\u201d, \u201cnot to the UK\u201d or \u201cnot on AliExpress any more\u201d. Hold the mouse on it for the title, rating and when it was read.',
          'One reading is kept for each product and all pages show that one, so no two pages can differ. A reading older than 26 hours is taken again when somebody opens a page that shows the link.',
          'Nothing beside a link means AliExpress did not answer about it. Nothing is guessed.',
          'Compared with 9 real pages on 28 December: 7 prices equal. On 2 the page was 11p and 12p cheaper, because it was opened in an AliExpress account that gets its own 3% Business discount. The connection does not show a discount that belongs to one buying account.',
          '<b>Product Hunt</b>, <b>Hunting Intelligence</b> and <b>Supplier problems</b> read through it too. The office Chrome reads AliExpress only while no account is connected.',
          'What we <b>paid</b> still comes from the order books and the Main Sheet; the connection does not replace it.'] },
        { h: 'Who goes first, and how fast (28 December)', items: [
          'AliExpress allows the whole app only so many calls a second. On 28 December the jobs that run by themselves were measured taking that allowance from a hunter: 8 of 32 reads of a hunter\u2019s search were refused while the three-links round ran, none of 30 outside it.',
          '<b>A person goes first.</b> While a hunter\u2019s Auto-fill or supplier search is running, every job that runs by itself waits (25 seconds at most), and the hunter\u2019s own reads are asked again up to eight times before they are given up.',
          '<b>The jobs are paced.</b> The three-links round, the link watch and Hunting Intelligence\u2019s picture searches send one call after another: each job no faster than about three calls a second, three at once. When AliExpress says the calls come too fast, the gap between them grows; it shrinks back while the line is quiet.',
          '<b>Everything is counted.</b> The calls, the refusals and the picture searches of AliExpress\u2019s own day (it turns at 16:00 UK time in winter) stand in Research status on the Hunting dashboard.',
          'When AliExpress imposes a pause longer than ten seconds, nothing is sent into it: the jobs rest until it is over, a hunter\u2019s Auto-fill is read by the office reader meanwhile, and for 15 minutes afterwards every job goes at half speed (Research status says so). Management is told only when the pause is five minutes or longer.',
          'Seen live on 28 December at 14:30: three jobs fell into the same minute and AliExpress paused the app for 32 seconds. The pace above (three calls a second for each job, half speed after a pause) dates from that.',
          'The app\u2019s daily limit is not shown to the portal; it stands in the AliExpress developer console. If it is ever reached, lower \u201cListings a minute\u201d in Research status (Management): it takes effect at the next round, with no deploy.' ] },
        { h: 'If something looks wrong', items: [
          'AliExpress did not bring you back \u2192 paste the address of the page it left you on into the small box under Connect.',
          'An account shows Stopped \u2192 press Connect again on its row.',
          '\u201cThe stored secret can no longer be opened\u201d \u2192 the Engine\u2019s own key was changed; store the App Secret and connect the accounts again.' ] }
      ] },

    { key: 'alibabaConnect', label: 'Alibaba connection', checked: '28 Dec 2026',
      what: 'The portal\u2019s door to Alibaba.com, through the company\u2019s own Alibaba app. The App Secret is stored once, our buyer account is authorised, and a test box reads one product. No other page uses it yet.',
      who: 'Management', source: 'Alibaba.com Open Platform, read live',
      flow: [
        { k: 'person', t: 'The App Secret is stored once', d: 'Copied from the app\u2019s App Overview page into step 1. Alibaba is asked whether the secret belongs to the AppKey before anything is kept.' },
        { k: 'person', t: 'Our Alibaba buyer account is connected', d: 'Press Connect. Alibaba opens; sign in and press Sign in And Authorize. Alibaba sends you back and the portal keeps the permission.' },
        { k: 'check', t: 'Is the code from your own press?', d: 'A code is taken only from the person who pressed Connect, within 30 minutes.',
          outs: [ { a: 'Yes', b: 'the account stands as Working, with its last day' }, { a: 'No', b: 'nothing is kept; press Connect again' } ] },
        { k: 'auto', t: 'The connection is renewed', d: 'Once an hour the Engine looks and renews the day\u2019s permission by itself, as long as the authorisation lasts: 7 days while the app stands on Test at Alibaba.' },
        { k: 'auto', t: 'Management is told in time', d: 'When a quarter of the authorisation is left, on its last day, and when Alibaba refuses a renewal three times in a row.' }
      ],
      bullets: [
        { h: 'What it may do', items: [
          '<b>Reads only</b>: a product, its stock and the delivery to the UK. The Engine refuses any other Alibaba call, so no order can be placed or paid from here.',
          '<b>Nothing Alibaba sends is stored.</b> It is shown on the page and then gone, because Alibaba\u2019s agreement asks for written approval before its data is kept.',
          'The App Secret and the permission are stored <b>sealed</b>, in no backup, and no page shows them.' ] },
        { h: 'If something looks wrong', items: [
          'Alibaba did not bring you back \u2192 paste the address of the page it left you on into the small box under Connect.',
          'The account shows Stopped \u2192 press Connect again on its row.' ] }
      ] },

    { key: 'supplierDesk', label: 'Supplier sourcing', checked: '28 Dec 2026',
      detail: [
        { h: 'Judging a supplier row', items: [
          'A page that loads proves <b>nothing</b> \u2014 AliExpress keeps the page of a product that is gone. The figures beside the link come from the AliExpress connection and are the test.',
          'Cost moved 30p+ since yesterday \u2192 it is counted on the board; from 50p it is red, from \u00a31 critical, and worth revising the price.',
          'No supplier anywhere on a listing that sells \u2192 that is the worst case on the page; it is sorted by 30-day sales for that reason.',
          'An account sending no costs <b>and</b> no buying links for 14 days \u2192 its order book is not connected. A processor who is behind shows as <b>costs behind</b> instead.',
          'Alternatives are looked for only when a selling listing\u2019s supplier is gone. The bar is <b>4.9 rating, 5,000 sold, 500 reviews and ships to the UK</b>; the best usable one takes the dead link\u2019s place by itself, and all are shown on eBay Live Tracking \u2192 Supplier problems, not here.'] },
        { h: 'What the board shows without an item number', items: [
          'Live listings with <b>no supplier anywhere</b>.',
          'Cost moves of <b>30p and over since yesterday</b>. A cost that only flips between two variations is left out of the count; the tab lists every move.',
          'Accounts whose order book has sent <b>no cost and no buying link</b> in 14 days \u2014 the book is not connected.'] },
        { h: 'The rules', rows: [
          ['Three slots', 'Three supplier links per selling listing, covering everything sold in the last 28 days.'],
          ['Variations', 'Never compared with each other \u2014 the 120cm light is not judged against the 80cm. Each carries its own cost and verdict.'],
          ['Auto-reprice', 'Shadow only: the price each variation would be set to is shown, and sent nowhere.'],
          ['Sale events', 'A listing inside a running sale event is marked <b>locked</b> \u2014 eBay refuses the revision until a person takes it out in Seller Hub.'],
          ['Who sees it', 'Management, Ops Head, Pricing, Team Lead and Order Processors \u2014 earnings stripped for the order team.'],
          ['Link filling', 'The watch runs every 15 minutes, but each link is re-read once a day (every 2 hours if it is in trouble). At :32 each hour known links are put on recent orders. A hunt\u2019s own links are copied across every 15 minutes.'] ] },
        { h: 'Before you decide', items: [
          '<b>Yaseen Bhai and Rabia Masood are left out</b> of every figure on the board until the owner says otherwise.'] }
      ],
      what: 'One item number, and everything we know about where it is bought: all three suppliers, today\u2019s cost, every past order and what was paid, and each variation judged on its own.',
      who: 'Management, Ops Head, Pricing, Team Lead and the Order Processors',
      source: 'The same Engine read the Price revision card uses',
      flow: [
        { k: 'person', t: 'You type an item number', d: 'With no item number the page is the board instead \u2014 live listings with no supplier anywhere, 30p-and-over cost moves since yesterday, and accounts whose order book sends neither costs nor buying links.' },
        { k: 'auto', t: 'Its three suppliers come up with today\u2019s cost', d: 'Which one is the main supplier, how each is working, and the cost paid on every past order against the supplier it was bought from.' },
        { k: 'stop', t: 'A variation is never compared with another variation', d: 'The owner\u2019s rule: never set the 120cm light\u2019s cost against the 80cm one. Each variation carries its own cost and its own verdict.' },
        { k: 'auto', t: 'The suggested new price is shown, and sent nowhere', d: 'The automatic repricing runs in shadow: you see the price each variation would be set to. Nothing leaves the page.' },
        { k: 'check', t: 'Is the listing inside a running sale event?', d: 'eBay will refuse the revision while it is.',
          outs: [ { a: 'In a sale event', b: 'marked locked \u2014 a person takes it out in Seller Hub first' }, { a: 'Free', b: 'the revision can be made' } ] },
        { k: 'auto', t: 'The links keep themselves filled', d: 'Links are re-read once a day, every 2 hours if in trouble; a hunt\u2019s own product links are copied across within about 15 minutes of go-live.' }
      ],
      bullets: [
        { h: 'The rules', items: [
          '<b>Three supplier links per selling listing</b>, covering everything that sold in the last 28 days.',
          '<b>Every variation on its own.</b> Sizes and colours have different costs; a single average would be a lie.',
          'The auto-reprice is <b>shadow only</b> \u2014 shown, never sent.',
          'A listing in a <b>running sale event is locked</b>: eBay refuses the revision until somebody takes it out of the event in Seller Hub.' ] },
        { h: 'The board, when you give no item number', items: [
          'Live listings with <b>no supplier anywhere</b>.',
          'Cost moves of <b>30p and over since yesterday</b>. A cost that only flips between two variations is left out of the count; the tab lists every move.',
          'Accounts whose order book has sent <b>no cost and no buying link</b> in 14 days \u2014 the book is not connected.' ] },
        { h: 'Who sees what', items: [
          'Opened to the <b>order team</b> (Order Processors and their Team Lead) in December \u2014 the Engine strips their earnings.',
          'Whether a supplier link is actually alive is answered by the <b>office reader</b>, not by the Engine: AliExpress keeps the page of a product that is gone, so a page that loads proves nothing.',
          'If AliExpress shows a robot check, the reader <b>stops and waits for a person</b>. We never route around it.' ] }
      ] },

    { key: 'mgmtDesk', label: 'Management desk', checked: '29 Dec 2026',
      detail: [
        { h: 'Reading the night\u2019s letters', items: [
          '<b>Books vs orders</b> failing on a closed day is the most serious one on the list \u2014 the ledger and reality have parted.',
          '<b>The 0.8 law</b> failing means profit is being overstated by 25%; it is caught within a day for that reason.',
          '<b>A dead account feed</b> beats every other letter for urgency: nothing downstream of it can be trusted.',
          'Ads vs eBay\u2019s official report differing by a little is normal mid-day and not normal on a closed day.'] },
        { h: 'The nightly battery \u2014 02:10 UK in winter, 03:10 in summer, fifteen kinds of check', items: [
          '<b>Books match orders</b>, per closed day.',
          '<b>Books carry the 0.8 law</b> \u2014 a slip back to pre-VAT books would overstate profit by 25%, and this catches it within a day.',
          'No sync job stuck failing (erroring six hours with no success).',
          '<b>Every account feed alive</b> \u2014 an account that sold this week but has been quiet 18 hours means a dead token or a collapse.',
          'Intraday ads agree with eBay\u2019s official report \u00b7 fee sanity \u00b7 duplicates \u00b7 future-dated rows \u00b7 zero-priced listings.'] },
        { h: 'How it heals itself', rows: [
          ['Stale nightly job', 'At :32 each hour, six nightly jobs are checked; any that has not finished cleanly since 02:00 UTC is run again, two an hour.'],
          ['Missing backup', 'The Google copy (49 tabs in seven spreadsheets) starts just after 23:00 UK in winter, midnight in summer, and works in parts of about four minutes until every table is in. A table that fails twice is named in a letter to Management, and the battery rings if no complete backup lands within 26 hours.'],
          ['A letter', 'Is resolved only after acting. <b>Mark all handled</b> appears when a type has more than three open. It is for a flood, not for tidying, and pricing or advertising letters need a note.'],
          ['First place to look', 'Account health, then the Alerts centre \u2014 the battery has almost certainly already filed a letter.'] ] },
        { h: 'Before you decide', items: [
          '<b>Manage a task</b> lets Management and the Ops Head end, withdraw, edit, reassign or permanently delete any task by its number; a delete cannot be undone.'] }
      ],
      what: 'The approvals and the pending work that only Management can clear.',
      who: 'Management, Ops Head and Team Lead (Manage a task is Management and Ops Head only)', source: 'The Engine\u2019s pending queues',
      flow: [
        { k: 'auto', t: 'Anything needing Management arrives here', d: 'New people waiting for access, department items waiting for a decision, letters nobody has acted on.' },
        { k: 'person', t: 'You approve or refuse', d: 'A new person\u2019s role and shift are set on Staff &amp; accounts, which the Registrations tile opens.' },
        { k: 'auto', t: 'Letters are filed by the nightly battery', d: 'The checks run at 02:10 UK in winter and 03:10 in summer; each failure becomes a letter in the Alerts centre, at most eight a night.' },
        { k: 'person', t: 'Resolve a letter only after acting on it', d: '<b>Mark all handled</b> exists for a flood, not for tidying up.' },
        { k: 'auto', t: 'A missed job heals itself', d: 'Each hour, a nightly job that has not finished since 02:00 UTC is run again, two an hour.' }
      ],
      bullets: [
        { h: 'The nightly battery (02:10 UK, 03:10 in summer)', items: [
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

    { key: 'staffPerformance', label: 'Staff performance', checked: '22 Dec 2026',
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
          'Every answer is a click box, never a dropdown. Staff cannot open this page. A Team Lead can, and his own file is in the list.'] },
        { h: 'Before you decide', items: [
          'Attendance points: on time 100, late up to 15 minutes 75, up to 30 minutes 50, later 25, half day 50, uninformed absence 0. Informed, sick and leave days are not scored.',
          'Only <b>Management and the Team Lead</b> can save a weekly review; the Ops Head can read but not save.'] }
      ],
      what: 'How each person is doing, daily and weekly: who came and when, who was absent and why, the manager\u2019s own rubric, and what the portal itself recorded of their output.',
      who: 'Management, Ops Head and Team Leads', source: 'The day log, the weekly review, and the portal\u2019s own output figures',
      flow: [
        { k: 'person', t: 'The day log is pulled from the clock-ins and saved by hand', d: 'Press <b>Pull clock-ins</b>, check the rows, then <b>Save the day</b>. A day nobody saves stays unlogged.' },
        { k: 'person', t: 'Lateness, absence and sickness are recorded with their paper', d: 'A sick note or a leave letter is attached to the day it belongs to \u2014 not kept in somebody\u2019s messages.' },
        { k: 'person', t: 'Once a week the rubric is answered', d: 'Every answer is a click box with its points on it. The week\u2019s attendance and the portal\u2019s own output figures sit beside the rubric while you answer it.' },
        { k: 'auto', t: 'The score is worked out in three stated parts', d: 'Rubric 50% (the manager\u2019s judgement) \u00b7 Attendance 25% (from the day log) \u00b7 Output 25% (tasks on time, reports filed, hunts approved). Each part is shown separately as well as combined.' },
        { k: 'check', t: 'A part is missing?', d: 'It never drags anybody down.',
          outs: [ { a: 'Missing part', b: 'the weights re-balance over what is known' }, { a: 'All three present', b: '50 / 25 / 25' } ] },
        { k: 'stop', t: 'Files are for managers only', d: 'A person\u2019s score, trend, attendance record, documents, warnings and praise are open to Management, the Ops Head and Team Leads only.' }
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

    { key: 'alerts', label: 'Alerts centre', checked: '22 Dec 2026',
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
          'Rates arrive as the workbook stores them and are shown as percentages; money is rounded once, at the end.'] },
        { h: 'Before you decide', items: [
          'Pricing and advertising letters should be handled within <b>2 hours</b>, everything else within 6; the overdue ones go to Management in one digest a day.',
          'Between 10:00 and 23:00 UK, an account with <b>no order for over an hour</b> rings as sleeping.'] }
      ],
      what: 'Every letter the system has written \u2014 what broke, on which day, with the numbers \u2014 and who has dealt with it.',
      who: 'Management, Ops Head, Team Lead and CS; the Advertising Manager sees advertising alerts only', source: 'The alerts workbook (up to 5 minutes old) and the portal\u2019s own letters. Opened from Management desk \u2192 Alerts',
      flow: [
        { k: 'auto', t: 'A check fails and writes a letter', d: 'Many come from the nightly battery at 02:10 UK (03:10 in summer); the rest from the hourly watches \u2014 an order unprocessed too long, an account gone quiet, a backup that did not land.' },
        { k: 'auto', t: 'The letter keeps its own words', d: 'CRITICAL, WARNING, REMINDER, INFO, ALARM are printed exactly as the workbook wrote them. A severity nobody has seen before still appears as itself rather than being forced into a known one.' },
        { k: 'person', t: 'You act on it \u2014 and only then resolve it', d: '<b>Mark all handled</b> exists for a flood of the same letter, not for tidying the screen.' },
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
          'The <b>nightly battery</b> (02:10 UK, 03:10 in summer): books against orders, the 0.8 profit law, stuck syncs, dead account feeds, ads against eBay\u2019s official report, fee sanity, duplicates, future-dated rows, zero-priced listings.',
          'The hourly watches: unprocessed orders past one working day, dark accounts, late deliveries, stock, standards, a missing backup past 26 hours.' ] }
      ] },

    { key: 'deptTasks', label: 'Department task boards', checked: '22 Dec 2026',
      detail: [
        { h: 'What raises work on each board', rows: [
          ['Advertising', 'Campaign set-up, CPC research, Potential CPC reviews, loss reviews and keyword documents.'],
          ['Orders', 'Only old supplier-link tasks, and no new ones are raised since 14 October. Unprocessed orders ring as alerts and are not counted here.'],
          ['Listings', 'New listings, listing revisions and listings to end.'],
          ['Hunting', 'Hunts sent back for revision. Missing-link tasks are no longer raised.'],
          ['CS', 'Query tasks only. Cases, refunds and replacements are worked on their own pages.'] ] },
        { h: 'Who lands where', rows: [
          ['Product Hunter', 'Hunting tasks'], ['Order Processor', 'Order tasks'],
          ['Advertising Manager', 'Advertising tasks'], ['Item Lister', 'Listing tasks'],
          ['CS', 'CS tasks'], ['Management / Ops Head', 'The live Business overview'] ] },
        { h: 'Worth knowing', items: [
          'The board is the <b>first entry of its department</b> in the sidebar, so a person opens the portal on their own work.',
          'The same job appears on your own <b>My tasks</b> \u2014 it is one task seen from two sides, never two lists to clear.'] },
        { h: 'Before you decide', items: [
          '<b>Overdue</b> counts a task only once it is a full 24 hours past its deadline, and never while it is waiting for approval.'] }
      ],
      what: 'The first page of every department \u2014 Advertising tasks, Order tasks, Listing tasks, Hunting tasks, CS tasks. The same board, filled with that department\u2019s own work.',
      who: 'Everyone on their own department\u2019s board; Management, Ops Head, Team Lead and Sales Operations open all five', source: 'The task store',
      flow: [
        { k: 'auto', t: 'Your department decides where you land', d: 'A Product Hunter lands on Hunting tasks, an Order Processor on Order tasks, an Advertising Manager on Advertising tasks, and so on. Management lands on the Business overview instead.' },
        { k: 'auto', t: 'The board counts that department\u2019s open work', d: 'Open, overdue, the oldest waiting, who carries how many, and the last 12 finished. It does not list the open jobs.' },
        { k: 'person', t: 'You do the work in My tasks', d: 'Nothing can be opened or handed back on this board.' },
        { k: 'stop', t: 'One board per department, never two lists of the same work', d: 'What is on your own My tasks is the same job seen from your side.' }
      ],
      bullets: [
        { h: 'The five boards', items: [
          '<b>Advertising tasks</b> \u00b7 <b>Order tasks</b> \u00b7 <b>Listing tasks</b> \u00b7 <b>Hunting tasks</b> \u00b7 <b>CS tasks</b>.',
          'Each is the first entry of its department in the sidebar, so a person opens the portal on their own work.' ] }
      ] },

    { key: 'approvals', label: 'Pending approvals', checked: '22 Dec 2026',
      detail: [
        { h: 'Before you approve', items: [
          'Read what the refusal would cost: approving a submitted task closes it as completed. An approved listing revision also raises the campaign task.',
          'A hunt is judged against the <b>\u00a34 profit principle</b>; keywords against the competitor list; a refund against the order\u2019s own earning.',
          'New staff are not approved here \u2014 that is done on Staff &amp; accounts.',
          'If you are not the right person to judge it, return it with the reason rather than approving to clear the list.'] },
        { h: 'How the gate behaves', rows: [
          ['Order', 'Oldest first, always.'],
          ['A tile', 'Is the count of the list it opens \u2014 press one saying eleven and eleven rows open.'],
          ['An approval granted', 'Closes that task as completed. A new task follows only when the work has a next step, or it was a listing revision.'],
          ['A return', 'Always carries its reason, so the work comes back fixable rather than guessed at.'] ] },
        { h: 'What comes through this one gate', items: [
          'Submitted tasks, waiting hunts, and listers\u2019 requests to reject a product. Refunds, replacements and new staff are decided on their own pages.',
          'Oldest first, always \u2014 so nothing is approved merely because it sits near the top.',
          'A tile\u2019s number <b>is</b> its list: press a tile saying eleven and eleven rows open. The count and the list are one read.'] }
      ],
      what: 'The submitted tasks and hunts waiting on a decision, oldest first.',
      who: 'Management, Ops Head and Team Lead', source: 'Submitted tasks and the hunt queue. Management sees every submitted task; others only the ones they assigned',
      flow: [
        { k: 'auto', t: 'Submitted tasks and waiting hunts land in one list', d: 'It is the <b>Waiting on you</b> tab of the Management desk; this page takes you there.' },
        { k: 'auto', t: 'Oldest first', d: 'So nothing is approved simply because it is near the top.' },
        { k: 'person', t: 'You decide tasks in place', d: 'Approve, or return with a comment. A hunt opens Hunt approvals, because it needs an account, a lister, an ad type and a deadline.' },
        { k: 'auto', t: 'Each tile is the count of the list it opens', d: 'If a tile says eleven, pressing it shows eleven rows. The tile and the list can never disagree.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'A tile\u2019s number IS its list \u2014 the same read answers both.',
          'Approving a submitted task completes it; a follow-on task is raised only when there is a next step.',
          'A return always carries the reason, so the work comes back fixable rather than guessed at.' ] }
      ] },

    { key: 'reports', label: 'My reports', checked: '22 Dec 2026',
      detail: [
        { h: 'What the grid tells Management', rows: [
          ['A gap in a row', 'A checkpoint missed \u2014 and it stays missed; it does not roll into the next one.'],
          ['The colours', 'Green on time, amber late, red missed.'],
          ['The value-addition line', 'The one field worth reading properly \u2014 counts say activity, this says contribution.'] ] },
        { h: 'How reporting runs', rows: [
          ['Cadence', 'Two reports a shift, about four hours apart, Pakistan time: Shift 1 at 18:30 and 23:15, Shift 2 at 01:00 and 06:00.'],
          ['What you file', 'The counts for your department and a summary. The value-addition line is required on the <b>last report of the shift</b> only.'],
          ['The labels', 'Count fields, the prompt and the grid legend all come from the server, so a change to the rules shows up here by itself.'],
          ['A missed checkpoint', 'Stays visible as missed. It does not roll into the next one.'] ] },
        { h: 'Before you decide', items: [
          'A report is <b>late</b> more than 20 minutes after its checkpoint and <b>missed</b> once the next checkpoint arrives. A missed report does not lock the portal.'] }
      ],
      what: 'The report each person files through the day, and the grid that shows who has filed.',
      who: 'Everyone has their own; Management, Ops Head and Team Lead see the grid', source: 'The reporting checkpoints',
      flow: [
        { k: 'auto', t: 'Checkpoints come round through the shift', d: 'Four-hourly. Your page shows which are due, which are in and which are missed.' },
        { k: 'person', t: 'You file what you did', d: 'The counts and a summary; the last report of the shift also needs the value-addition line.' },
        { k: 'auto', t: 'Every label on the page comes from the server', d: 'The count fields, the prompt and the grid legend are never written into the screen, so a change to the reporting rules appears here by itself.' },
        { k: 'auto', t: 'Managers read the grid', d: 'Everybody\u2019s filings in one picture, folded inside Staff performance.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>Two reports a shift</b>: 18:30 and 23:15 for Shift 1, 01:00 and 06:00 for Shift 2 (Pakistan time).',
          'The fields are the server\u2019s, never this page\u2019s \u2014 nothing here can drift from the rules.',
          'A missed checkpoint stays visible as missed; it does not roll up into the next one.' ] }
      ] },

    { key: 'deptBoard', label: 'Departments', checked: '22 Dec 2026',
      detail: [
        { h: 'What a rising count means', items: [
          'One department climbing while others hold \u2192 a person is off, or a rule is raising work faster than it is cleared.',
          'Every department climbing \u2192 look at the feeds, not the people; something upstream is raising work wrongly.',
          'The 15-minute cross-check disagreeing \u2192 trust neither number until Truth Check says which path is wrong.'] },
        { h: 'The rules', rows: [
          ['A tile equals its list', 'The cards show counts only: open, overdue, oldest, by person and by type. Pressing one opens nothing.'],
          ['The cross-check', 'Every 15 minutes a separately written query counts the same thing a different way.'],
          ['If they disagree', 'Truth Check shows it as a failure. This page does not show the disagreement.'],
          ['Where it lives', 'The Departments tab of the Management desk, beside Waiting on you, Queues, Manage a task and Alerts.'] ] },
        { h: 'Before you decide', items: [
          '<b>Overdue</b> counts a task only once it is a full 24 hours past its deadline, and never while it is waiting for approval.'] }
      ],
      what: 'How much open work each department is carrying, counted independently and checked against itself.',
      who: 'Management, Ops Head and Team Lead', source: 'The Engine\u2019s task register',
      flow: [
        { k: 'auto', t: 'Open work is counted per department', d: 'Straight from the register, not from anybody\u2019s sheet.' },
        { k: 'auto', t: 'Every 15 minutes the count is checked against a second sum', d: 'A separately written query counts the same thing a different way. If the two disagree, Truth Check shows it as a failure.' },
        { k: 'person', t: 'You read who is carrying what', d: 'Each card shows its open work by person and by type. The jobs themselves are in My tasks.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'The cards are <b>counts, not links</b>.',
          'The cross-check runs every <b>15 minutes</b> and is visible on Truth Check.',
          'It is the Departments tab of the Management desk.' ] }
      ] },

    { key: 'accountReport', label: 'Account report', checked: '22 Dec 2026',
      detail: [
        { h: 'Reading an account honestly', items: [
          '<b>Coverage first.</b> If the range is only part covered, every total under it is part of a month, not a month.',
          '<b>Sold (sheet) against Sold (API).</b> A gap between them means the book is behind eBay, not that sales fell.',
          '<b>Late now</b> is a live figure \u2014 it moves while you read, and it is the one that costs the account its standards.',
          'eBay\u2019s own rating is not here; open Account health for it.'] },
        { h: 'Every figure on it', rows: [
          ['Sold', 'The register\u2019s sheet figure, with eBay\u2019s own API figure as a sub-line under it.'],
          ['Actual profit', 'Raw profit less returns, summed for the range.'],
          ['VAT to HMRC', 'What is owed on the range.'],
          ['Margin \u00b7 AliExpress cost', 'As registered metrics, same definition everywhere.'],
          ['Coverage', 'How much of the range actually has data \u2014 printed, so a short total is never read as a whole one.'],
          ['Late now', 'What is running late at this moment.'],
          ['Rating', 'Not shown here \u2014 it is on Account health.'] ] },
        { h: 'Worth knowing', items: [
          'Every number is a <b>registered metric</b>: one definition, used by every page that shows it.',
          'The chart draws red sold bars and green profit bars side by side, by Pakistan day.',
          'There is no advertising panel here; use the advertising pages.'] }
      ],
      what: 'One account over 7, 30 or 90 days. The page itself is retired: these figures sit at the foot of the Business overview.',
      who: 'Management and Ops Head', source: 'The metric register \u2014 one agreed definition per figure',
      flow: [
        { k: 'person', t: 'You pick an account and a range', d: 'Everything below answers for exactly that.' },
        { k: 'auto', t: 'Each figure is a registered metric', d: 'Sold (with eBay\u2019s own figure under it), actual profit, VAT owed, margin, AliExpress cost, how much of the range the data covers, and what is late right now.' },
        { k: 'auto', t: 'eBay\u2019s seller standards are on Account health', d: 'They are not drawn beside the money here.' },
        { k: 'auto', t: 'The chart draws sold bars and profit bars side by side', d: 'Days are Pakistan days.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Every number is a <b>registered metric</b>: one definition, used by every page that shows it.',
          '<b>Coverage</b> is printed \u2014 if part of the range has no data, you are told rather than shown a smaller total as if it were whole.',
          'There is no advertising panel here; use the advertising pages.' ] }
      ] },

    { key: 'accountHealth', label: 'Account health', checked: '22 Dec 2026',
      detail: [
        { h: 'What a quiet account actually means', items: [
          'Sold this week but silent <b>18 hours</b> \u2192 a dead token or a collapsed feed, not a quiet market. The nightly battery rings for exactly this.',
          'A whole account dark for days \u2192 check its ads are running and its listings are live before looking at the market; ABRT went dark on 1 December with 11 active ads against 44 paused.',
          'One feed stale, the rest fine \u2192 a nightly job that has not finished since 02:00 UTC is re-run hourly, two at a time; if it still shows an error, the job is failing, not missing.'] },
        { h: 'What is on each row', rows: [
          ['Live figures', 'Read from the Engine\u2019s own copy of eBay, not from a sheet.'],
          ['Last night\u2019s snapshot', 'Sits behind every figure, so you see direction as well as level.'],
          ['A feed not answering', 'The row keeps its last synced count, or shows 0. The error is listed under <b>Engine sync</b> below the table \u2014 check there before believing a figure.'],
          ['Who may open it', 'Management and the Ops Head, plus anyone given this page by name. For them last night\u2019s revenue is removed, but today\u2019s live 7-day revenue is still sent.'] ] },
        { h: 'How to use it', items: [
          'This is the <b>first page to open</b> when anything anywhere looks wrong.',
          'Each account is read <b>live from the Engine</b>, with last night\u2019s snapshot behind each figure so you see direction as well as level.',
          'A feed that is failing is named under Engine sync, not on the row itself.',
          'Account totals live here, so the page is Management and the Ops Head, plus anyone given it by name.'] },
        { h: 'Before you decide', items: [
          'The page opens with <b>eBay\u2019s own seller standards</b> and the not-as-described and not-received rates against other sellers; red means eBay rates it High or Very High.'] }
      ],
      what: 'One row per selling account with the handful of figures Management actually checks, and last night\u2019s trend behind each.',
      who: 'Management and Ops Head, plus anyone given the page by name', source: 'Live from the Engine, with the nightly snapshot behind it',
      flow: [
        { k: 'auto', t: 'Each account is read live', d: 'Not from a sheet \u2014 from the Engine\u2019s own copy of eBay.' },
        { k: 'auto', t: 'Last night\u2019s snapshot sits behind every figure', d: 'So you see the direction, not only the level.' },
        { k: 'check', t: 'Something looks wrong anywhere in the portal?', d: 'This is the first page to open.',
          outs: [ { a: 'An account is quiet or failing', b: 'it shows here first' }, { a: 'All green', b: 'the problem is on the page, not the feed' } ] },
        { k: 'stop', t: 'Account totals live here', d: 'The server keeps it to Management, the Ops Head and people given the page by name.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Live read first, snapshot second \u2014 the trend never replaces today.',
          'A failing feed is named under Engine sync; the row can still show an old figure or 0.' ] }
      ] },

    { key: 'vatBreakdown', label: 'VAT breakdown', checked: '22 Dec 2026',
      detail: [
        { h: 'Judgement calls this page settles', items: [
          'Whether an account is earning: raw profit after the 0.8 and after CPC. It has no per-listing view \u2014 use Product sourcing &amp; profit for one listing.',
          'Whether advertising is affordable for that account: the CPC line against the raw profit line, as totals.',
          'What is actually owed: VAT to HMRC is a separate line, not a share of profit.',
          'Why two screens differ by a little on a live day: the footer says how many orders have real eBay fees so far.'] },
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
        { k: 'auto', t: 'VAT to HMRC is shown on its own', d: 'At the top, for this month only and per account: 20% of (sold \u2212 eBay fees ex VAT \u2212 AliExpress \u2212 CPC ex VAT). The range and account buttons do not change it.' },
        { k: 'stop', t: 'No step is hidden', d: 'The page exists because a profit figure with no visible arithmetic is a figure nobody can check.' }
      ],
      bullets: [
        { h: 'The law, in order', items: [
          '<b>Order earning</b> = sale price \u2212 eBay\u2019s real fees.',
          '<b>Raw profit</b> = 0.8 \u00d7 (order earning \u2212 AliExpress cost) \u2212 CPC ad fees ex VAT.',
          '<b>Actual profit</b> = raw profit \u2212 returns.',
          'The same law runs on the Business overview, Sales analysis and every account page \u2014 this page is where you watch it work.' ] }
      ] },

    { key: 'itemRisk', label: 'Product Returns', checked: '2 Jan 2027',
      detail: [
        { h: 'When a product is called', rows: [
          ['Decide now', 'At our normal return rate, so many returns would happen by chance <b>less than once in 100</b>. Never on fewer than 3 returns.'],
          ['Keep an eye on', 'Less than 5 in 100.'],
          ['Counted', 'Orders of the last <b>120 days</b>, cancelled ones left out. The same product in several accounts is one product, matched by title. Worked out again every 10 minutes.'],
          ['Too early', 'Most returns open within 21 days, so the newest weeks still rise.'] ] },
        { h: 'Your supplier rules (2 January 2027)', rows: [
          ['First choice', 'Rating <b>4.5 to 5</b>, <b>500 or more sold</b>, and Choice with free delivery from \u00a38 (or free delivery). The three cheapest that pass come first.'],
          ['Product of \u00a38 or more', 'The delivery rule is set aside.'],
          ['Reviews', 'The 1, 2 and 3 star reviews are read first, then the newest. <b>Delivery</b> and <b>quality</b> complaints rule a supplier out when they are 3 or more and over 3% of all ratings, or 2 or more and over 5% of the last 90 days. Until they are read, the shop\u2019s own marks from the AliExpress connection stand in: 4.5 or more for delivery speed and for \u201citem as described\u201d. The card then says \u201cPasses, by the shop\u2019s marks\u201d.'],
          ['Only if nothing passes', 'The seller is studied: <b>92% positive</b>, <b>10,000 sold</b> in the store (more sold comes first), steady sales of about <b>8,000 a month</b>, and good reviews on its other products. The reason and the ticked boxes stand on the card.'],
          ['What AliExpress does not show', 'A store\u2019s monthly sales. The portal counts them from two readings at least a week apart; until then the box shows a question mark.'],
          ['Same product', 'A supplier with the same photo counts as the same. A look-alike needs a person to tick that the photos were compared.'] ] },
        { h: 'What each choice does', rows: [
          ['Any choice', 'Saved with your name, the date and your note. The Team Lead is told, except for \u201cWatch for 30 days\u201d.'],
          ['Fix, stop, change', 'The choice is an instruction to the team. It does not end, pause or edit anything on eBay by itself.'],
          ['Buy from this one', 'Writes the supplier as <b>link 1</b> on every live listing of the product, and new orders are bought from it.'],
          ['Keep as spare', 'Writes it in link 2 or 3.'],
          ['Afterwards', 'The return rate before and since the decision stands on the product. It comes back to \u201cDecide now\u201d by itself when returns are high again, or after 30 days of watching.'] ] },
        { h: 'Early warning', items: [
          'At 09:00 UK every day: a supplier first used for a product in the last 45 days that already has <b>2 returns in its first 30 orders</b> is reported once to Management and the Team Lead.'] },
        { h: 'Three titles', rows: [
          ['Returns', 'What came back. The old \u201cEvery return\u201d and \u201cRefund rate\u201d are parts of it: products with one or two returns stand under \u201cToo few to judge\u201d, any product is found by name, and each refund is shown by what stood behind it: a return, a not-received case, or neither.'],
          ['Not received', 'eBay\u2019s \u201citem not received\u201d cases on orders of the last 120 days, and where the parcel was on the day the buyer wrote. A parcel already marked delivered does not blame the product.'],
          ['Late tracking', 'The old \u201cLate tracking\u201d and \u201c2-day marks\u201d in one. On time = the first tracking number by the <b>end of the second working day</b> after the sale (Monday to Friday, UK time, bank holidays left out). Last 30 days.'] ] },
        { h: 'Who made it late', rows: [
          ['We bought it late', 'Bought on the second working day after the sale or later, or not bought yet.'],
          ['Supplier sent it late', 'Bought sooner than that, and the number still came late.'],
          ['When a product is called', 'From <b>4 late orders</b>, when its rate is a quarter or more above our normal and bad luck does not explain it. Not received: from <b>3 cases</b>.'] ] }
      ],
      what: 'The few products that come back, go missing or get their tracking late more often than bad luck can explain, who can fix it, and new suppliers that pass your rules.',
      who: 'Management, Ops Head, CS, Team Lead, Product Hunters and Order Processors. Management, Ops Head and Team Leads decide.', source: 'eBay returns and cases, our orders, the AliExpress connection, and reviews read in the office Chrome',
      flow: [
        { k: 'auto', t: 'Every product\u2019s returns are compared with our normal rate', d: 'A small number of orders needs a higher rate before it is called.' },
        { k: 'check', t: 'Is it more than bad luck?', d: 'Then it stands under \u201cDecide now\u201d.',
          outs: [ { a: 'Yes', b: 'on the list, with a suggested choice and the reason' }, { a: 'Nearly', b: '\u201cKeep an eye on\u201d' }, { a: 'No', b: '\u201cNormal\u201d' } ] },
        { k: 'person', t: 'You press one of four boxes', d: 'Fix the listing, change the supplier, stop selling, or watch for 30 days.' },
        { k: 'person', t: 'For a new supplier, press \u201cSearch AliExpress\u201d', d: 'The portal searches by our photo and the supplier\u2019s photo, and reads the best-sold look-alikes first. Reviews are read next, and only a supplier that passes gets a button.' },
        { k: 'auto', t: 'Before and after are compared', d: 'It needs about 30 orders older than three weeks.' }
      ],
      bullets: [
        { h: 'The boxes at the top', items: [
          '<b>Decide</b>: the list, the graphs and the suppliers.',
          '<b>Refund rate</b>: refunded orders by product.',
          '<b>Every return</b>: all returns by product, with the reasons and the acknowledgements.',
          '<b>Not received</b>, <b>Late tracking</b> and <b>2-day marks</b>: parcels, by product.',
          '<b>Acknowledge</b> needs a comment and clears the product in that box for everybody.'] }
      ] },

    { key: 'productSourcing', label: 'Product sourcing & profit', checked: '28 Dec 2026',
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
          ['Who may open it', 'Management, Ops Head and Pricing. The server also answers a Team Lead, with every earning removed.'] ] },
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
        { k: 'stop', t: 'Profit per unit is on the page, so the roles are tight', d: 'Management, Ops Head and Pricing. The server strips the earnings for anyone else it answers.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Same answer as the Price revision item card \u2014 one read, two places, never two versions of the truth.',
          'The item number lives in the address (<b>#productSourcing/&lt;item id&gt;</b>), so links are shareable.' ] }
      ] },

    { key: 'pageUpdates', label: 'Page updates', checked: '29 Dec 2026',
      detail: [
        { h: 'The box above every page', rows: [
          ['What it says', 'A small box in the line at the top of every page, for everybody: <b>when the page was last updated</b> (UK time), <b>how often it updates</b>, and whether that is <b>on time</b>. Press it for every feed behind the page.'],
          ['Read on opening', 'The page has no feed to wait for: it reads its saved records each time it is opened (Idea box, Rules, Staff & accounts, Calculator, Inbox and the like).'],
          ['It looks again', 'Once a minute while the portal is in view, always after the page\u2019s own data.'] ] },
        { h: 'What each status means', rows: [
          ['On time', 'Every feed of the page kept its own rhythm.'],
          ['Late', 'A feed missed <b>three turns in a row and at least 30 minutes</b>; a once-a-day feed is <b>more than 3 hours</b> behind. The Terapeak reader is late after 10 minutes of silence; the UK suppliers\u2019 collector on the office PC after 26 hours.'],
          ['One account late', 'The feed runs, but the named eBay account did not answer in that time. Every connected account is judged on its own.'],
          ['First reading awaited', 'Nothing has arrived yet since the portal began to note that feed. It is never shown as on time.'] ] },
        { h: 'The rhythms', rows: [
          ['Every 2 to 5 minutes', 'Orders, campaigns, today\u2019s views, buyer messages, today\u2019s ad spend, order costs, parcel tracking, the PPC rules. The AliExpress picture search: every minute.'],
          ['Every 15 minutes', 'Ads in each campaign, violations, supplier links, signals, and the sheets that hand their rows over: hunts, tasks, reports and order books. A daily profit sheet somebody edited comes in the same 15 minutes, an unedited one once an hour.'],
          ['Every hour', 'Listings, past traffic, eBay fees, returns and cases, feedback, sales events, seller level, policy check, advertising totals, item costs, competitors\u2019 sold counts.'],
          ['Once a day', 'The 30-day sales of each listing and the morning advertising report.'] ] }
      ],
      what: 'One list of every page of the portal: its last update, how often it updates by its own process, whether that is on time, and what updates it.',
      who: 'Management and Ops Head; the box above each page is for everybody', source: 'The record every background job leaves when it finishes, and the time each sheet last handed its rows over',
      flow: [
        { k: 'auto', t: 'Each job files the time it finished', d: 'Every background job, and every account inside it, leaves its own time.' },
        { k: 'auto', t: 'The page\u2019s feeds are read together', d: 'Each page has its list of feeds, the main one first. The rhythm is read off the clock the job really rides.' },
        { k: 'check', t: 'Is any feed behind its own rhythm?', d: 'Three turns missed and at least 30 minutes; 3 hours for a daily one.',
          outs: [ { a: 'No', b: 'On time' }, { a: 'Yes', b: 'Late, with the feed and the account named' } ] }
      ],
      bullets: [
        { h: 'How to use it', items: [
          'Press <b>Late</b>: the list shows only the pages behind, and a press on a row shows which feed.',
          'A status says the page\u2019s data arrived on time. Whether two calculations agree is the <b>Truth Check</b> page\u2019s work.' ] }
      ] },

    { key: 'truthCheck', label: 'Truth Check', checked: '22 Dec 2026',
      detail: [
        { h: 'What each result means', rows: [
          ['Both paths match', 'The figure can be quoted. It is evidence.'],
          ['Paths differ', 'Do not pick one. The gap itself is the finding \u2014 it has caught real faults before.'],
          ['Penny audit fails', 'The day book does not add up to what the pages show, or a row\u2019s profit is not its order earning less its VAT. <b>Stale</b> means the day\u2019s book has no rows yet.'],
          ['Sync health red', 'The numbers may agree and both be stale \u2014 which is why this sits on the same page.'] ] },
        { h: 'How the verification works', rows: [
          ['Path A', 'The figure as every page reads it.'],
          ['Path B', 'The same figure worked out again by separately written code.'],
          ['They match', 'The figure is evidence, not a claim.'],
          ['They differ', 'Both numbers are shown with the gap \u2014 neither is quietly preferred.'],
          ['The penny audit', 'Every night at 22:00 UTC, profit and VAT for each account\u2019s days 2 to 7 back are re-added from the books; a gap of more than 5p fails.'],
          ['Sync health', 'Whether each feed actually ran \u2014 so two matching stale numbers cannot pass as healthy.'] ] },
        { h: 'When to open it', items: [
          'When a figure is disputed. It answers with evidence rather than with another dashboard.',
          'A number that agrees with itself proves nothing; two independent paths do.'] }
      ],
      what: 'The page that checks the other pages. The main figures are computed a second time, independently, and the two answers are put side by side. Anything not yet checked is counted under Unverified.',
      who: 'Management and Ops Head', source: 'Two separate calculations of the same thing',
      flow: [
        { k: 'auto', t: 'Path A: what the pages show', d: 'The figure as every screen reads it.' },
        { k: 'auto', t: 'Path B: a separately written recompute', d: 'The same figure worked out again by different code, so a shared mistake cannot agree with itself.' },
        { k: 'check', t: 'Do they match?', d: 'Counts must match exactly; profit and VAT must agree within 5p a day.',
          outs: [ { a: 'Match', b: 'the figure is evidence, not a claim' }, { a: 'Differ', b: 'the gap is shown with both numbers \u2014 neither is quietly preferred' } ] },
        { k: 'auto', t: 'Sync health sits beside it', d: 'Whether each feed actually ran, so a matching pair of stale numbers cannot pass as healthy.' }
      ],
      bullets: [
        { h: 'Why it exists', items: [
          'A number that agrees with itself proves nothing. <b>Two independent paths and a penny audit</b> do.',
          'Open it when a figure is disputed \u2014 it answers with evidence rather than with another dashboard.' ] }
      ] },

    { key: 'staffAdmin', label: 'Staff & accounts', checked: '22 Dec 2026',
      detail: [
        { h: 'Before you remove somebody', items: [
          'Remove <b>deactivates</b> and keeps the archive \u2014 nobody is erased.',
          'The handover moves their open work in one click; without it the tasks are orphaned where nobody sees them. In December this moved 23 tasks for one person and 58 listing revisions for another.',
          'Check the eBay accounts they held links for: connection health must still read <b>4/4</b> afterwards.'] },
        { h: 'The lifecycle', rows: [
          ['Approve or add', 'Role and shift are set here. The role decides what a person can open, plus any page added or taken away for them by name.'],
          ['Edit anyone', 'Role, shift, department.'],
          ['Remove', '<b>Deactivates</b> at once \u2014 they cannot sign in from their next click. Handing over their open work is a separate step: you pick who takes it and press Move.'],
          ['Removed staff', 'Keep their archive. Nobody is erased.'],
          ['eBay accounts', 'Each with its four sheet links and <b>4/4 connection health</b> \u2014 anything less names which one is down.'] ] },
        { h: 'Worth knowing', items: [
          'Offboarding has been used in anger: 23 open tasks moved in December when one person left, 58 listing revisions when another did.',
          'Every read this screen needs is fired in one tick, so the slow backend load is paid once rather than five times.'] },
        { h: 'Before you decide', items: [
          'Only a <b>super admin</b> can bring a removed person back or give someone the Management or Ops Head role.'] }
      ],
      what: 'Who works here and what they may open, plus the eBay accounts and whether each is properly connected.',
      who: 'Management and Ops Head', source: 'The staff register and the account connections',
      flow: [
        { k: 'person', t: 'A new person is approved, or added directly', d: 'Their role and shift are set here. The role decides their pages, apart from any page given or removed by name.' },
        { k: 'person', t: 'Somebody leaves: Remove', d: 'Remove deactivates. It shows the offboarding checklist and then their open tasks. Nothing moves until you choose who takes them.' },
        { k: 'auto', t: 'Removed people keep their archive', d: 'They are deactivated, never erased.' },
        { k: 'auto', t: 'Each eBay account shows its four links and its connection health', d: 'Four out of four, or it tells you which one is down.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>Remove means deactivate</b>, with the checklist and the handover \u2014 not delete.',
          'The role decides what a person can open, plus pages given or removed for them by name. The shift does not open pages.',
          '<b>4/4</b> means the portal can open that account\u2019s four Google Sheets. It says nothing about the eBay connection \u2014 that is on Account health.' ] }
      ] },

    { key: 'adSignals', label: 'Advertising signals', checked: '22 Dec 2026',
      detail: [
        { h: 'Acting on one', items: [
          'A signal is a <b>prompt, not a verdict</b> \u2014 open the listing before you pause anything.',
          'Acknowledging clears it for you only; a colleague still has theirs.',
          'Went-negative signals for the day can be acknowledged with a note, which is what the next person reads.'] },
        { h: 'How a signal behaves', rows: [
          ['Where it sits', 'On this page and on CS signals. They are no longer pinned on the home screen.'],
          ['How it leaves', 'When <b>that person</b> acknowledges it with a comment, or by itself once it is more than <b>4 days</b> old.'],
          ['Money rows', 'Served only to profit-cleared roles; a lister gets the same card with counts and reasons and no money keys at all.'],
          ['An unknown item', 'The signal carries the listing\u2019s <b>title</b> instead of a number \u2014 and is shown as a title, never dressed up as one.'] ] }
      ],
      what: 'The loud ones. What the advertising feed wants somebody to look at today, pinned until a person acknowledges it.',
      who: 'Advertising Manager, Management, Ops Head, Team Lead', source: 'The signals feed',
      flow: [
        { k: 'auto', t: 'A signal is raised', d: 'Something moved far enough to be worth a person\u2019s eyes.' },
        { k: 'auto', t: 'It waits on this page', d: 'Not yet acknowledged ones first. The page refreshes every 5 minutes; signals are no longer pinned on the home screen.' },
        { k: 'person', t: 'You acknowledge it', d: 'A comment is required. It clears for you only; after 4 days it drops off for everybody.' },
        { k: 'stop', t: 'Money is shown only to roles cleared for money', d: 'The server decides that before the card is sent; a lister gets the same card with counts and reasons and no money at all, laid out so the rows are absent rather than empty.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'A signal stays until <b>that person</b> acknowledges it, or until it is more than <b>4 days</b> old \u2014 then it drops off even if nobody looked.',
          'Where the item number is unknown the signal carries the listing\u2019s <b>title</b> instead \u2014 and it is shown as a title, never dressed up as a number.' ] }
      ] },

    { key: 'adtoolStopped', label: 'Activated and stopped', checked: '22 Dec 2026',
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

    { key: 'adtoolPeak', label: 'Peak time listings', checked: '30 Dec 2026',
      detail: [
        { h: 'Judging a peak candidate', items: [
          'Look at the money it spends <b>outside</b> its own hours \u2014 that is the whole saving.',
          'A listing that sells across the day is not a peak listing, however strong its best hour looks.',
          'Putting it on the peak list with hours is what makes it real: suggestions are never acted on.',
          'With live apply off, the row records what would have been sent \u2014 useful for a week\u2019s evidence before switching on.'] },
        { h: 'How the switching works', rows: [
          ['System suggested', 'Every advertised listing whose units land mostly in one part of the day, with the money it spends outside that part.'],
          ['Management\u2019s list', 'The list the hours switch acts on. The team adds and removes by hand, and every new listing joins <b>by itself at 09\u201313</b> the night after it goes live (not on Yaseen Bhai or Rabia Masood).'],
          ['At the start of the hours', 'The ad goes ACTIVE. At the end it goes PAUSED.'],
          ['Live apply on', 'The change is sent to eBay.'],
          ['Live apply off', 'Nothing is sent \u2014 it is recorded as what <b>would</b> have been sent, and the row says so in plain words.'],
          ['The hours', 'Picked from boxes, never typed; the page shows the exact text it will send.'],
          ['The campaign', 'You may name which campaign the hours switch \u2014 the picker offers only the running CPC campaigns that listing has an ad in. Left alone it means all of them.'],
          ['Thresholds', 'Printed from the live settings the answer carries, never typed into the page.'] ] },
        { h: 'The three views', items: [
          'Three separate pages: <b>Morning</b> 09\u201313, <b>Evening</b> 17\u201322, and <b>All day</b> \u2014 the CPC listings on neither list. The old Peak time listings page now opens Morning.'] },
        { h: 'Before you decide', items: [
          'The advertising rules pause a morning or evening listing for that session once <b>\u00a32</b> has gone since its last order; an all-day one at <b>\u00a33</b> with no order today when its 3-day and 7-day ROAS are both under 3.5.',
          'A listing stopped on <b>three days</b> goes to the Rerun box, and only Management can let it run again, from the next day.'] }
      ],
      what: 'Listings that sell mostly in one part of the day, and the peak list \u2014 part hand-kept, part filled by the new-listing rule \u2014 which the system switches on and off at those hours. For Management, each product\u2019s history box opens with its profit-per-order-after-ads graph (see Profit after ads).',
      who: 'Advertising, Management, Ops Head', source: 'The hourly sales pattern and the team\u2019s own list',
      flow: [
        { k: 'auto', t: 'System suggested', d: 'Every advertised listing whose units land mostly in one part of the day, with the money it spends outside that part. The thresholds are printed from the live settings, never typed into the page.' },
        { k: 'person', t: 'The team keeps the peak list', d: 'Management, the Ops Head and the Advertising Manager can add or remove; new listings join it automatically. The hours switch acts on this list, not on the suggestions.' },
        { k: 'auto', t: 'At the start of the hours the ad goes active; at the end it is paused', d: 'The hours are picked from boxes, never typed, and the page shows the exact text it will send.' },
        { k: 'check', t: 'Is live apply on for that account?', d: 'Switching an ad is a write to eBay, so it goes through the one sanctioned path there is.',
          outs: [ { a: 'On', b: 'the change is sent' }, { a: 'Off', b: 'nothing is sent \u2014 it is written down as what WOULD have been sent, and the row says so' } ] },
        { k: 'person', t: 'You can name the campaign the hours switch', d: 'The picker offers only the running pay-per-click campaigns that listing actually has an ad in, read from the Engine, so it cannot offer one the save would refuse. Left alone, it means every one of them.' }
      ],
      bullets: [
        { h: 'The three views', items: [
          '<b>Morning</b>, <b>Evening</b> and <b>All day</b> are three pages. All day is not a list you keep: it is every CPC listing on neither Morning nor Evening.',
          'Morning hours <b>09\u201313</b>, evening hours <b>17\u201322</b> \u2014 the same hours the advertising rules use.' ] },
        { h: 'Rules', items: [
          'The hours switch acts only on the <b>peak list</b>; suggestions are suggestions. The advertising rules also act on all-day listings.',
          'Every row says in plain words whether it was sent or only recorded.',
          'Hours are <b>picked, not typed</b>, and the page shows the exact text it will send.' ] }
      ] },

    { key: 'mktDesk', label: 'Marketing strategy', checked: '28 Dec 2026',
      what: 'The page marketing is run from. Every live listing of an account, what it plays in on eBay right now, and the mechanism it should play in this month, with the sums. You pick a play, see the exact steps, prove it on one listing, then authorise it, and the portal sends it to eBay and writes down eBay\u2019s answer to every step. No listing is left without a mechanism. Under every listing sits the Market data box: its best competitor\u2019s demand and Terapeak, on one click, with the decision graphs. Every box on the page is a click box that shows its own listings and figures; the plan\u2019s other work lines (click adverts, packs, stock, costs, supplier, pages, e-mail picks, delivery test, season end) and the account\u2019s two graphs stand under the plays.',
      who: 'Management and Ops Head \u00b7 the Market data box opens for every signed-in person on Product history, All Account Listings and the Ads command centre', source: 'eBay itself, read live (every running and scheduled sale, multi-buy, order discount and coupon of the account) \u00b7 the Engine\u2019s orders, adverts, traffic and prices of the last 30 to 60 days \u00b7 the management calculator',
      flow: [
        { k: 'auto', t: 'Opening an account reads eBay', d: 'Every running and scheduled promotion of the account is read from eBay and opened for its member listings (kept 15 minutes; \u201cRead eBay again\u201d reads afresh). If eBay cannot be read, the listings are shown but nothing can be played.' },
        { k: 'auto', t: 'Each listing gets its sums', d: 'Price (the full price is worked back when eBay is discounting it in a sale), supplier cost (the sheet\u2019s, else what the orders paid, else the hunt\u2019s), fee category, and its own advert cost an order over the last 30 days. The management calculator says what one order leaves now and at each discount.' },
        { k: 'check', t: 'Where does the listing stand this month?', d: 'One segment a listing.',
          outs: [ { a: 'Fix first', b: 'out of stock, no cost on record, or a loss at full price: a task for a person, nothing new switched on' }, { a: 'Price first', b: 'the price itself is the move' }, { a: 'Protect and grow', b: 'a top seller: no sale event' }, { a: 'Sale event', b: 'one of the best-placed 20 of the shop' }, { a: 'Multi-buy', b: 'a second unit adds profit' }, { a: 'Coupon and mix-and-match', b: 'a light discount only' }, { a: 'Adverts and offers only', b: 'too thin for any discount' } ] },
        { k: 'auto', t: 'Every mechanism is marked keep, add, change or stop', d: 'Against what eBay shows now: the sale, the multi-buy ladder, the private coupon, the buy-any-2 discount, watcher offers, the price. The advert is shown and never moved from here.' },
        { k: 'person', t: 'You press a play', d: 'Price revision \u00b7 Sale event \u00b7 Multi-buy ladder \u00b7 Private coupon for past buyers \u00b7 Buy any 2 in the shop \u00b7 Offers to watchers. With listings ticked, the play covers the ticked ones; with none ticked, every listing it has work for.' },
        { k: 'auto', t: 'The exact steps are shown first', d: 'In the order they would go to eBay. Nothing has been sent.' },
        { k: 'check', t: 'Has this play been proved on eBay?', d: 'A play must go through on one listing before it may run on many.',
          outs: [ { a: 'Not yet', b: '\u201cTest on one listing\u201d: the listing that sells the least, or the one you ticked. A test coupon is paused again (removed, where eBay will not pause one that has not started) and nobody is e-mailed; a test order discount is removed again' }, { a: 'Proved', b: 'the Authorise button opens for the whole list' } ] },
        { k: 'person', t: 'You authorise', d: 'The plan is worked once more from eBay as it stands that minute, the steps are written down, and the sending starts.' },
        { k: 'auto', t: 'The portal sends step by step', d: 'One step after another. A step that depends on an earlier one (a ladder put back after it was taken down) is not sent if the earlier one did not go through. A step is marked before eBay is called, so nothing is ever sent twice. With the page closed, the two-minute job finishes the run.' },
        { k: 'auto', t: 'eBay is read again', d: 'The table shows what now stands, and the run with eBay\u2019s own words stays under \u201cPlays sent from this page\u201d.' },
        { k: 'person', t: 'You click any box', d: 'An account box, a number box, a play\u2019s name, a work line or a review number: the table shows exactly its listings, and a panel above it says what they are, counted. A second click, or \u201cShow every listing\u201d, closes it. (28 Dec 2026)' },
        { k: 'auto', t: 'Competitors are found by night', d: 'From 00:12 UK, two finds a minute on two minutes of every five until 40 are done that night (the window closes at 06:50): first the listings a person opened while that day\u2019s eBay allowance was used, then the listings that sold in 30 days and have no competitor yet, best sellers first. The finder has 240 eBay calls of its own above the people\u2019s limit, so a listing promised for tonight is looked for even after a day that used everything. (28 Dec 2026)' }
      ],
      bullets: [
        { h: 'Rules the plan is worked by', items: [
          'What a listing plays in is read from <b>eBay itself</b>, never from the hourly copy.',
          'Every sum is the <b>management calculator\u2019s</b>, with the listing\u2019s own advert cost an order in it. No supplier cost on record = no discount offered.',
          '<b>Floor</b>: no discount where an order would then leave under \u00a31.00.',
          'A <b>sale and a multi-buy both apply</b> to the same order, so a listing is never in both. A listing in a sale gets no watcher offer and no coupon.',
          '<b>Multi-buy</b>: 10 / 12 / 15% for 2 / 3 / 4 units where every step leaves more than the step before; else 5 / 7 / 10%; else none.',
          '<b>Sale event</b>: at most 20 listings a shop, 15% (20% with room), 7 days. Only listings with 45% or more of the price left before adverts, some demand, live 14 days, price unchanged 14 days. A listing in a sale of under 10%, or listed in a sale eBay applies no discount to, is taken out.',
          '<b>Top sellers</b> (20 or more sold in 30 days, or on the protected list) get no sale event.',
          '<b>Private coupon</b>: 10%, listings up to \u00a315, past buyers only, one use each, budget \u00a3100, at most \u00a35 an order, 30 days. <b>Buy any 2</b>: 5% off the order.',
          '<b>Watcher offers</b>: 5%; 10% for a listing live 30 days with no sale in 30 days; none in a sale, out of stock, or where 5% would leave under the floor. The ten-minute offer job reads these figures.',
          '<b>Price</b>: a rise of 10% or more in the last 45 days that halved the sales is undone; a loss at full price is lifted to its target (at most 25%); a selling listing under target is lifted by at most 12%, and only while its sales hold (at least 70% of the 30 days before). A listing in a sale, a listing with variations and an account whose revisions are off are never repriced here.',
          'The figures above are the page\u2019s settings (<span class="mono">mk_\u2026</span> rows in the settings table) and can be changed there.' ] },
        { h: 'What the page never does', items: [
          'It never switches an advert on or off and never ends a campaign. The PPC rules own the adverts; a listing with no advert is put into a pay-when-it-sells campaign by the hourly gap filler.',
          'It never sends anything without a signed-in manager\u2019s own press, and never a whole play before that play went through on one listing.',
          'It never touches a <b>held</b> listing, and never deletes a sale: a sale left with no listing is paused, and where eBay will not pause a sale its end date is brought forward, so its record stays on eBay.',
          'A multi-buy ladder cannot be edited on eBay once it runs, so changing one listing of it means taking the ladder down and putting it back for the listings that keep it. The steps show this before you authorise.' ] },
        { h: 'Every box is a click box (28 Dec 2026)', items: [
          'An <b>account box</b> opens the account with its summary: listings by segment, out of stock, no cost on record, held, 30 days\u2019 sales and advert spend. Clicking the open account\u2019s own box shows the same.',
          'A <b>number box</b> shows exactly the listings it counts: every live listing, in a discount now, on adverts only, in a discount once the plan is played, on adverts only then, changes waiting, tasks, held. The panel above the table counts what they are in.',
          'A <b>play\u2019s name</b> shows the listings that play has work for, counted by add, change and stop. Its Test and Play buttons are as before.',
          'A second click, or \u201cShow every listing\u201d, closes the box. The segments and the search narrow whatever box is open. Click boxes only: no drop-down lists.' ] },
        { h: 'The plan\u2019s other work lines (28 Dec 2026)', items: [
          'The 30-day plan of 23 December has an aim and eight work lines. The six plays cover Prices and Offers; the other lines are click boxes with their listings and, on each row, why that listing is on the line. They are <b>tasks for a person and information: nothing on these lines is sent to eBay</b>.',
          '<b>Click adverts</b>: a live click advert that cost \u00a31 or more in 30 days and costs more an order than the listing leaves before any click, or spent \u00a310 with no sale. A person pauses it or lowers its bid on the Ads command centre (pause only).',
          '<b>Packs</b>: 20 or more orders in 60 days with 12% or more taking two or more units: packs of 2 and 4 (or 3) as their own listings.',
          '<b>Stock</b>: out of stock and sold in the last 30 days (a good seller sells 4 or more). <b>Missing costs</b>: no supplier cost on record.',
          '<b>Supplier</b>: a cheaper supplier where the price that pays is more than 25% above today\u2019s; a second supplier for the shop\u2019s ten best sellers before 6 February.',
          '<b>Pages: main photo</b>: 5,000 impressions or more and a click rate under 60% of the shop\u2019s middle one (taken among listings with 3,000 impressions; needs five of them). <b>Pages: details</b>: 150 views or more, in stock, and under 35% of the shop\u2019s conversion.',
          '<b>E-mail and coupon picks</b>: three products a shop for the coupon e-mail to past buyers (4 or more sold in 30 days, in stock, still above the floor at 10% off, most orders in 60 days first). <b>Delivery test</b>: the ten best sellers in stock. <b>Season end</b>: Christmas and winter titles.',
          '<b>Review numbers</b>: units sold in 7 days, adverts as a share of 30 days\u2019 sales, good sellers out of stock, listings with no cost. The plan\u2019s own targets and reading dates (6, 14, 16, 20 and 21\u201322 January) open under the first of them.',
          'Every threshold is the plan\u2019s own starting value and a setting (<span class="mono">mk_\u2026</span> rows): Management can change each.' ] },
        { h: 'The decision graphs (28 Dec 2026)', items: [
          'From the owner\u2019s file \u201cSell it or skip it, in 16 graphs\u201d. <b>Graphs 1 and 16</b> belong to a whole account and stand on this page: <b>Winner share</b> (how much of the month\u2019s profit the best 1% and 10% of listings bring) and <b>The whole shop on one page</b> (units sold against profit an order: Scale, Fix, Push, Stop; the lines at 30 sold and \u00a32.00).',
          '<b>Graphs 2 to 15</b> stand inside every listing\u2019s Market data box and in the Product Hunt page\u2019s brief, under \u201cWays to sell\u201d: open water, crowding, life cycle, rating sweet spot; money steps, strongest lever, profit hill, risk picture, delivery speed; needed ROAS, bad luck or bad product, the next pound of adverts, signal or noise, reputation. They stand side by side in one run, the drawn ones first; the tag on a card is its stage.',
          'Every sum is the <b>company calculator\u2019s</b>, with the owner\u2019s bars: \u00a33.00 pays, \u00a32.00 to \u00a33.00 is an idea. A live listing is worked at its own price, its own cost and its own advert cost an order; a hunted product at the price the brief proposes.',
          '<b>Information only.</b> No graph blocks, prices, pauses, ends or lists anything; nothing reads a graph to decide.',
          '<b>How three of them speak</b> (set after the first live reading, 28 Dec). <b>Risk picture:</b> a product that holds \u00a32.00 in 70% of the tries, but not \u00a33.00, is called <b>an idea</b>, not fragile. <b>Bad luck or bad product:</b> judged against the lowest bar the product can reach; with no advert sale it says luck or product, and once the click advert has brought sales it speaks of the <b>advert</b> (what one advert sale cost in clicks), never of the product, because sales that came without an advert are not counted there. <b>Signal or noise:</b> the usual pace is the 28 days before the last two periods; when nothing sold in them the period before stands in, and one period alone is never called a drop. Two periods above the band are named a real rise.',
          '<b>NO DATA, never a guess.</b> A graph whose input is missing says so and names it. Not held per listing yet: positive feedback against orders, not-as-described cases and late delivery (graph 15 shows refunds against sales instead); days out of stock, day by day (graph 14 reads a drop beside the stock).',
          'The three advert graphs (11 to 13) and the fee lines of the money steps are shown to the people who see fee lines on the Hunting pages (Management and Ops Head); everyone else sees the profit only.',
          'The file\u2019s thresholds (30 sold and 15% sell-through, a 5% price war, 15% rising, 4.0 to 4.7 stars, elasticity 2.6, 20,000 tries with 70% and 40%, 5% for bad luck, \u00a310 test cap, 16 sales for a signal) are starting values and settings (<span class="mono">dg_\u2026</span> rows).' ] },
        { h: 'The Market data box', items: [
          'On this page, <b>Product history</b>, <b>All Account Listings</b> and the <b>Ads command centre</b>. One click, nothing to type.',
          'The portal searches eBay UK for our listing\u2019s own title in its category, leaves out our own shops, keeps the titles that match (55% and over), opens the closest and takes the one that has <b>sold the most</b>.',
          '<b>When nobody words the product our way</b> (28 Dec 2026) it searches the product\u2019s own two or three words in the category and compares photographs: the same photograph is the same product. Failing that, the closest title is shown and marked \u201ccheck it is the same product\u201d.',
          '<b>What a find costs</b>: 5 to 7 eBay reads the first time, 3 when it is looked for again, and <b>one</b> read a week to refresh a kept competitor\u2019s price and sales. (Before 28 Dec: 11 to 19 every time.)',
          '<b>The day\u2019s eBay allowance</b>: eBay gives 5,000 reads a day, from 08:00 to 08:00 UK in winter; people may use 4,400 of them. A person\u2019s competitor search stops 120 reads before that, so the hunters\u2019 Auto-fill keeps working; the New item approval pre-read draws on the hourly jobs\u2019 share, the night finder on 240 of its own.',
          '<b>No double reading</b> (28 Dec 2026): our own listing is not read at eBay when our records hold its category; a seller whose sold count was read in the last two days is not read again (price, postage and title are always from the search made now); a keyword\u2019s number of listings is kept three days.',
          '<b>When the allowance is used</b>: the box says so, shows the closest best seller Terapeak lists for the keyword (named as a stand-in, never stored as the competitor), keeps a competitor already found as it was read, and puts the listing on the list for the night.',
          'The brief is the Product Hunt page\u2019s own: their delivered price, their purchase history, Terapeak for the main keyword (read by the Terapeak Chrome on the Hafiza account), our cost and our price.',
          'Another seller of the same product can be chosen with one click; the choice is kept.' ] }
      ] },

    { key: 'marketing', label: 'Marketing', checked: '22 Dec 2026',
      detail: [
        { h: 'The trade-off to weigh', items: [
          'A sale event lifts conversion but <b>locks the listing</b>: no revision until it is taken out in Seller Hub.',
          'An event ending unnoticed removes the discount from everything in it at once \u2014 which looks exactly like a sudden sales drop.',
          'Coverage of the every-item rule is the number to judge: a partial sale is a partial result.',
          'Amna ran a markdown sale 18\u201331 December and still fell \u2014 so a sale is not a cure for a delivery-estimate problem.'] },
        { h: 'What it tracks', rows: [
          ['Every sale event', 'Name, dates, status, discount and how many listings are in it \u2014 on every account.'],
          ['Coverage', 'How far the house rule of a sale on every single item is actually kept, as a number.'],
          ['14-day eligible', 'Listings in no running event whose price or title has not been seen to change for 14 days \u2014 they can be added now.'],
          ['Ending soon', 'Warned \u2014 an event ending unnoticed quietly takes the discount off everything in it.'] ] },
        { h: 'The knock-on', items: [
          'A listing in a <b>running sale event cannot be revised</b> \u2014 eBay refuses until it is taken out in Seller Hub. That is why Supplier sourcing marks those listings locked.'] },
        { h: 'Before you decide', items: [
          'A red box lists every listing whose sale discount takes its profit <b>under \u00a31</b>; Ending soon means within <b>2 days</b>.'] }
      ],
      what: 'Every sale event on every account, and whether the rule that every single item is in a sale is actually being kept.',
      who: 'Management, Ops Head, Advertising', source: 'eBay\u2019s own promotions',
      flow: [
        { k: 'auto', t: 'Every sale event is listed', d: 'Name, dates, status, discount and how many listings are in it.' },
        { k: 'check', t: 'Is every item covered?', d: 'The house rule is a sale on every single item.',
          outs: [ { a: 'Covered', b: 'shown as covered' }, { a: 'Not in any running event', b: 'listed if no revision was seen in the last 14 days; otherwise only counted as blocked' } ] },
        { k: 'auto', t: 'The 14-day-eligible list', d: 'Listings in no running event and past the 14-day revision rule: add these now.' },
        { k: 'auto', t: 'Ending soon is warned', d: 'An event ending unnoticed quietly takes the discount off everything in it.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'A listing in a <b>running sale event cannot be revised</b> \u2014 eBay refuses until it is taken out in Seller Hub. That is why Supplier sourcing marks those listings locked.',
          'Coverage of the every-item rule is shown as a number, not an opinion.' ] }
      ] },

    { key: 'liveSplit', label: 'Live listings (advertising)', checked: '22 Dec 2026',
      detail: [
        { h: 'What the four tiles tell you', items: [
          '<b>No campaign</b> on a listing that sells \u2192 free money left on the table; Potential CPC exists for exactly this.',
          '<b>Both</b> \u2192 check it is intended; paying twice for the same click is the usual cause of a bad ROAS.',
          'A listing in <b>more than one running campaign</b> is a real fault. This page counts CPC and General together under Both; it does not list the listings.',
          'If the four stop adding up to every active listing, the page is wrong and says so \u2014 trust the warning, not the tiles.'] },
        { h: 'The four tiles that must add up', rows: [
          ['CPC only', 'Cost-per-click campaign, no pay-per-sale membership.'],
          ['General only', 'Pay-per-sale only.'],
          ['Both', 'In both kinds at once.'],
          ['No campaign', 'Not live in any running campaign. A listing whose ad or campaign is only <b>paused</b> counts here too. The first 100 are named.'],
          ['The invariant', 'The four partition <b>every active listing exactly</b> \u2014 and the rule is printed on the page, so if they stop adding up the page says so.'] ] },
        { h: 'What this page does not do', items: [
          'Nothing can be paused from this page; pause an ad from <b>Where each listing advertises</b>. Paused, never ended.',
          'The Wrong advertising page was retired on 7 December.',
          'The split is checked again every 15 minutes on Truth Check.'] }
      ],
      what: 'Every active listing split four ways by how it is advertised, for the whole fleet and account by account.',
      who: 'Advertising Manager, Management, Ops Head, Team Lead', source: 'eBay campaign state, read by the Engine',
      flow: [
        { k: 'auto', t: 'Four tiles that add up to every active listing', d: 'Cost-per-click only \u00b7 pay-per-sale only \u00b7 both \u00b7 no campaign. The rule that they must add up exactly is printed on the page.' },
        { k: 'person', t: 'To pause an ad, open Where each listing advertises', d: 'This page only reads. Ads are paused, never ended \u2014 the standing advertising law.' },
        { k: 'auto', t: 'Listings in no campaign are named', d: 'The first 100, with their account.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'The four tiles <b>partition every active listing exactly</b> \u2014 if they stop adding up, the page is wrong and says so.',
          '<b>Live</b> means a running campaign, an active listing and an ad that is not paused.' ] }
      ] },

    { key: 'cpc', label: 'CPC research', checked: '22 Dec 2026',
      detail: [
        { h: 'Judging keyword research', items: [
          'Does it match what the competitor list actually shows, or what the lister hoped?',
          'Returning it with the reason is cheaper than approving weak keywords and paying for the clicks.',
          'Approving completes the task and tells the Advertising Manager to switch the campaign to CPC by hand; nothing is sent to eBay.'] },
        { h: 'The loop', rows: [
          ['Who researches', 'The lister, in their own workspace, with the competitor list beside them.'],
          ['Who decides', 'The Advertising Manager or Management, on the <b>Keyword approvals</b> page.'],
          ['A return', 'Always carries its reason.'],
          ['Task lists', 'There are only two in the whole system: My tasks and Pending approvals. This page feeds them; it does not invent a third.'] ] },
        { h: 'Before you decide', items: [
          'A keyword document falls due <b>72 hours</b> after a listing goes live in a CPC campaign, with 24 hours to finish it.'] }
      ],
      what: 'Where a lister works out the keywords for a listing. Off the sidebar since 3 September: the keyword flow now runs through the CPC Keyword Decision Engine.',
      who: 'Listers and the Listing Manager research; the Advertising Manager or Management decides', source: 'The research workspace and the approval queue',
      flow: [
        { k: 'person', t: 'The lister does the keyword research', d: 'In their own workspace, with the competitor list beside them.' },
        { k: 'person', t: 'They submit it', d: 'It goes to Keyword approvals, and the Advertising Manager is told.' },
        { k: 'check', t: 'Approved?', d: '',
          outs: [ { a: 'Approved', b: 'the task is complete; the campaign is switched to CPC by hand next' }, { a: 'Returned', b: 'with the reason, to be done again' } ] },
        { k: 'stop', t: 'There are only two task lists in the whole system', d: 'My tasks and Pending approvals. This page feeds them; it does not invent a third.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Keyword research is <b>approved before it is used</b>, never after.',
          'A return always carries its reason.' ] }
      ] },

    { key: 'potentialCpc', label: 'Potential CPC', checked: '22 Dec 2026',
      detail: [
        { h: 'Judging a nomination', items: [
          '<b>15+ orders ever</b> says the listing sells. It does not say it sells without advertising: orders made while it was advertised count too.',
          'No CPC in the last 3 days means you are not reading a rebound from money already spent.',
          'Check its supplier is alive first: advertising a listing with a dead supplier buys cancellations.',
          'The rule and its numbers are printed from the Engine, so if the page and the Engine ever disagree, the page is wrong.'] },
        { h: 'The self-filling rule', rows: [
          ['15 or more', 'Sales ever: the bigger of our own completed orders (cancelled and refunded left out) and eBay\u2019s own sold count.'],
          ['Not on CPC now', 'It is not already running a cost-per-click campaign.'],
          ['No CPC in 3 days', 'No click fee and no CPC ad switched on in the last three UK days, today included. General (pay-per-sale) ads do not count.'],
          ['Where the rule is printed from', 'The Engine\u2019s own answer, never typed into the page \u2014 so the page cannot state a rule the Engine is not running.'] ] },
        { h: 'Worth knowing', items: [
          'The self-filled list sits <b>above</b> the hand-written flow: it is a shortlist to nominate from, not a replacement for nominating.',
          'Advertising nominates \u00b7 Management decides \u00b7 after approval a keyword-research task opens, and once that is approved the switch writes \u201cCampaign CPC\u201d on the Main Sheet. It starts no ad on eBay.'] },
        { h: 'Before you decide', items: [
          'The 15 and the 3 days are settings, so they can be changed without a new version; the page prints the live numbers.'] }
      ],
      what: 'Listings that have earned the right to be advertised: Advertising nominates, Management decides.',
      who: 'Advertising nominates \u00b7 Management decides', source: 'The Engine fills the shortlist itself',
      flow: [
        { k: 'auto', t: 'The Engine fills the shortlist on its own', d: 'Fifteen or more sales ever (our completed orders or eBay\u2019s sold count, whichever is bigger), not on cost-per-click now, and no cost-per-click in the last three days. The rule and its numbers are printed from the Engine\u2019s own answer, never typed into the page, so the two cannot drift apart.' },
        { k: 'person', t: 'Advertising nominates from it', d: 'The shortlist sits at the top of the page, above the hand-written flow. It is a list to nominate from, not a replacement for nominating.' },
        { k: 'person', t: 'Management decides', d: 'Approval opens a keyword-research task. Once the research is approved, Management, Ops Head, Team Lead or the Advertising Manager press the switch, which only records it as a CPC listing.' }
      ],
      bullets: [
        { h: 'The self-filling rule', items: [
          '<b>15+ sales ever</b> (our orders or eBay\u2019s sold count, whichever is bigger), <b>not on CPC now</b>, <b>no CPC in the last 3 days</b>.',
          'Printed from the Engine, so the page can never state a rule the Engine is not running.' ] }
      ] },

    { key: 'ordersBoard', label: 'All orders', checked: '22 Dec 2026',
      detail: [
        { h: 'Judging the buckets', items: [
          '<b>Needs processing</b> is the only bucket that costs money every hour it sits.',
          '<b>Archived</b> is every still-open order whose ship-by passed more than 14 days ago. Most were delivered and never tracked, but an order nobody ever sent lands here too, so check it.',
          'A bucket that jumps overnight is usually a status sync, not a real change; check sync health before acting.'] },
        { h: 'The buckets, and what they mean', rows: [
          ['Needs processing', 'Open orders of the last <b>10 days</b> missing the AliExpress cost <b>or</b> the AliExpress order number (both are needed), with no tracking recorded. The order books are read every 2 minutes.'],
          ['Archived', 'Still open on eBay with a ship-by more than <b>14 days</b> past. Usually delivered and never tracked; the portal does not check that it was delivered.'],
          ['Counted how', 'From the Engine\u2019s settled truth, not from day tabs. Each bucket has its own window: All 90 days, Dispatched and Cancelled 30 days, Needs processing 10 days.'],
          ['One-tap copy', 'The AliExpress order number, because that number is what tracking is pulled with.'] ] },
        { h: 'Before you decide', items: [
          '<b>Overdue</b> leaves out any order that already has tracking recorded, even if eBay has not marked it sent.'] }
      ],
      what: 'eBay\u2019s own order-status list as a screen \u2014 every bucket counted over its own window, not just a day.',
      who: 'Management, Ops Head, Team Lead, Order Processors', source: 'The Engine\u2019s converged order truth',
      flow: [
        { k: 'auto', t: 'Every order is put in its bucket', d: 'From the Engine\u2019s own settled copy, not from day tabs. All = 90 days, Dispatched and Cancelled = 30 days, Needs processing = 10 days.' },
        { k: 'auto', t: 'Needs processing is a bucket of its own', d: 'Open orders of the last 10 days without both the AliExpress cost and the AliExpress order number. The order books are read every 2 minutes and the portal\u2019s own add box feeds it too.' },
        { k: 'person', t: 'One tap copies the AliExpress order number', d: 'Because that number is what tracking is pulled with.' },
        { k: 'stop', t: 'Archived is history, never \u201clate now\u201d', d: 'It holds open orders whose ship-by passed more than 14 days ago. Most were delivered and never tracked on eBay, but the portal does not prove it: a never-sent order ends up here too.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Counted from the converged truth, not day tabs: All = <b>90 days</b>, Dispatched and Cancelled = <b>30 days</b>, Needs processing = <b>10 days</b>.',
          '<b>Archived \u2260 late.</b> It is history.',
          '<b>Needs processing</b> = the AliExpress cost or order number is missing, order placed in the last 10 days. An older unbought order <b>drops out of this bucket</b>.' ] }
      ] },

    { key: 'orders', label: 'Today\u2019s orders', checked: '22 Dec 2026',
      detail: [
        { h: 'What a processor must not do', items: [
          'Do not rename a column to make it tidier \u2014 the whole chain matches on those exact words, trailing spaces included.',
          'Do not put two costs in one cell. It has broken the books before.',
          'Do not record tracking against the replacement; it goes on the <b>original</b> eBay order.',
          'Do not leave the cost blank \u201cfor now\u201d: a row without both fields counts as not processed, and stays in Needs processing until both are there.'] },
        { h: 'The two things that must be written', rows: [
          ['AliExpress cost', 'What was paid for it.'],
          ['AliExpress order number', 'Both together are what counts as processed.'],
          ['Then, when it ships', 'The tracking \u2014 which is what the delivery pages follow.'] ] },
        { h: 'Why the labels look odd \u2014 and must stay that way', items: [
          'The live tabs carry <b>\u201cOrder number\u201d</b> (column B, eBay) and <b>\u201cOrder Number\u201d</b> (column M, AliExpress) \u2014 same letters, different case. They are told apart by a hint, never by renaming a column the team reads every day.',
          '\u201cAli Express Link\u201d is two words on the sheet; \u201cCost \u201d and \u201cImage Link \u201d carry trailing spaces on wide tabs and none on narrow ones.',
          'The post-to block floats across <b>14 column positions</b> and is missing from <b>7 tabs entirely</b> \u2014 so no address field is ever assumed present; each renders only if the payload carries it.',
          'REPLACEMENT rows have no new-link column, so that field is drawn from what the server says is writable.',
          'Order earning and every buyer address field are decided <b>server-side</b>; this screen renders what arrives and derives nothing, and no field is ever merely hidden by styling.'] },
        { h: 'Before you decide', items: [
          '<b>Upload to eBay</b> sends the tracking to the buyer\u2019s order on eBay at once; it is not a draft.'] }
      ],
      what: 'The processor\u2019s own workspace for the day: the orders in front of them, and the two things they must write on each.',
      who: 'Order Processors, Management and Ops Head write \u00b7 Team Lead records tracking only \u00b7 CS reads', source: 'The live order book of each account',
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

    { key: 'replacements', label: 'Replacement orders', checked: '22 Dec 2026',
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
          ['The archive', 'Everything stays. A replacement is part of that order\u2019s story for good.'] ] },
        { h: 'Before you decide', items: [
          'What the processor records on the desk stays on the desk: the order-book row must be filled and the tracking added on eBay separately.'] }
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

    { key: 'sourcing', label: 'Sourcing links', checked: '28 Dec 2026',
      detail: [
        { h: 'Judging the Missing tab', items: [
          'It is sorted by <b>30-day sales</b>: the top row is the listing losing the most money by having no supplier.',
          'A link typed here cannot be overwritten by a sheet push \u2014 so typing it is the permanent fix, not a patch.',
          'Three slots exist so a dead supplier is not an outage. This page does not test links: a dead supplier shows on <b>Supplier problems</b>, not on Missing.',
          '16 December audit: <b>223 listings sell 2+ a week, and 15 of them had a dead supplier.</b>'] },
        { h: 'The rules', rows: [
          ['Three slots', 'Supplier 1, 2 and 3 per active listing.'],
          ['Where links come from', 'What is saved here, then the Main Sheet\u2019s supplier columns, the go-live record and the hunt. An empty slot is filled from AliExpress.'],
          ['Links marked \u201cfound\u201d', 'Every ten minutes the Engine takes up to twenty active listings with an empty slot, best sellers first. The supplier your team last bought from comes first; then it searches AliExpress with the listing\u2019s photo and its present supplier\u2019s photo. It fills only empty slots, only with the same photo, on sale, in stock, delivered to the UK, priced below our selling price, with no other pack size in its title, not a single piece where we sell a pair, and made for the same phone or console, our newest model included.'],
          ['A dead link switches by itself', 'When AliExpress says a selling listing\u2019s supplier is gone or does not deliver to the UK, that link is replaced by the best usable alternative: after two hours, or at once when no other link is live. Both are read again right before the switch. First come suppliers with 4.9 rating, 5,000 sold and 500 reviews, then another store, then the cheapest with delivery. Only a supplier that shows our listing\u2019s own photo, or that the hourly photo check called the same product, is put in. An alternative that would sell at a loss, or whose price does not fit the old one, is left for a person. The old link stays on record on <b>Supplier problems</b> with a <b>Put back</b> button, and Management can set the switching On or Off there.'],
          ['In photo check', 'A look-alike is not a link. The photo check (three runs an hour) compares it, and only a \u201csame product\u201d answer fills the slot.'],
          ['Fewer than 3 after a search', 'AliExpress has no other seller that passes. It is searched again after 14 days, or when a link changes.'],
          ['Your own link', 'A link written later in the sheet or on the hunt takes its slot back. A found link somebody removes is not put back.'],
          ['A link typed here', 'Lives in the portal\u2019s own store and <b>wins the merge</b> \u2014 a sheet push can never erase it.'],
          ['The Missing tab', 'Active listings with <b>no link recorded at all</b>, sorted by 30-day sales. A dead link still counts as a link, so a listing whose supplier died does not show here.'],
          ['The 09:00 letter', 'Points the Order Processors at it every day it is not empty. The Missing tab IS their queue.'] ] },
        { h: 'Before you decide', items: [
          'Order Processors, Team Lead, Management and Ops Head can edit; the Advertising Manager and CS only read. Clearing a portal link brings the sheet\u2019s link back.'] }
      ],
      what: 'Three supplier slots for every active listing, and the queue of listings that have none.',
      who: 'Order Processors, Team Lead, Management', source: 'The sheets\u2019 supplier columns plus the portal\u2019s own overrides',
      flow: [
        { k: 'auto', t: 'Links from the Main Sheet arrive through the Engine', d: 'Supplier 1, 2 and 3.' },
        { k: 'person', t: 'A link typed here is kept in the portal\u2019s own store', d: 'And it wins the merge \u2014 so a sheet push can never erase what somebody typed.' },
        { k: 'check', t: 'Has a listing no link recorded at all?', d: 'Then it is somebody\u2019s job today.',
          outs: [ { a: 'No link', b: 'it goes on the Missing tab, sorted by 30-day sales' }, { a: 'At least one, even a dead one', b: 'listed normally' } ] },
        { k: 'auto', t: 'The 09:00 letter points at it', d: 'Every day the Missing tab is not empty, the Order Processors are letter-ed. The Missing tab IS their queue.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>Three slots per active listing.</b>',
          'A link typed in the portal <b>beats</b> the sheet and cannot be overwritten by a push.',
          'Missing is sorted by <b>30-day sales</b> \u2014 the listing that sells most gets a supplier first.' ] }
      ] },

    { key: 'listDesk', label: 'Listing desk', checked: '22 Dec 2026',
      detail: [
        { h: 'Finding and freeing stuck work', items: [
          'Press the lister, not the task list \u2014 the desk is built people-first because that is how work gets stuck.',
          '<b>Take back</b> returns the product to Send to listers; use it when somebody is away or overloaded.',
          '<b>Delete task ends the product for good</b>: the hunt is marked deleted, is never sent to a lister again, and it cannot be undone. To free a stuck job use Take back.',
          'The comment trail and the hunt it came from are on the card, so you do not have to ask the hunter.'] },
        { h: 'What each press opens', rows: [
          ['A lister\u2019s name', 'Every task sitting with them, with its status.'],
          ['A task', 'The listing itself \u2014 the job card, the comment trail, and the hunt it came from.'],
          ['Take back', 'Returns the item to <b>Send to listers</b> so somebody else can have it. This is how a stuck listing is freed.'],
          ['Delete task', 'Kills the <b>product</b> for good, not only the job. It cannot be undone.'],
          ['A lister\u2019s own view', 'Their work, and reject-back with a reason \u2014 unchanged.'] ] },
        { h: 'Before you decide', items: [
          '<b>Send back to a hunter</b> (Management and Ops Head) returns the product to Revision required with a deadline of two days at most; no action works once an Item ID exists.'] }
      ],
      what: 'Every lister\u2019s name across the top; press one and everything sitting with them opens.',
      who: 'Listing leads, Team Lead, Management look \u00b7 only Management and Ops Head take back \u00b7 a lister sees their own', source: 'The listing task store',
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

    { key: 'listStudio', label: 'Listing studio', checked: '1 Jan 2027',
      what: 'Two links in, a finished new listing out: keywords, title, pictures, description, item specifics, checks, approval and the live figures of one product on one page. Every listing sent to a lister gets its file on that lister\u2019s desk in the same minute, under the account it was sent for; Management sees the whole team\u2019s work on the Team tab.',
      who: 'Management and Ops Head see everything. An Item Lister or Listing Manager sees only the listings sent to them', source: 'eBay (Browse, Taxonomy and the weekly report of the searches where our click adverts were shown), our AliExpress connection, Terapeak, our own adverts\u2019 keywords, buyers\u2019 messages on our similar products, and the writer on a company PC',
      flow: [
        { k: 'auto', t: 'A listing sent to a lister gets its file at once', d: 'When Management sends an approved listing to a lister, the portal makes its studio file in the same push, stamped with that task and that account. It is read at once (the pages, the keywords) and handed to the writer on a company PC, where three listings are written side by side: about two minutes for one, the oldest first. Nothing has to be pressed.' },
        { k: 'person', t: 'Paste the AliExpress link and the competitor\u2019s eBay link', d: 'Or press an approved hunt that is not live yet: its links come from the hunt.' },
        { k: 'auto', t: 'The portal reads everything in seconds', d: 'The competitor, up to 200 rival titles, eBay\u2019s item specifics for the category with eBay\u2019s own values, the supplier\u2019s page with every photo, Terapeak, our own adverts\u2019 keywords, the searches buyers typed, our live listings with the same words.' },
        { k: 'auto', t: 'The five main keywords are researched', d: 'The team\u2019s research sheet done by the portal: for each of the five, the listings eBay finds, Terapeak\u2019s sell-through, average sold price and units for 30 and 90 days, and the months the product sells in.' },
        { k: 'auto', t: 'The writer looks at the photos and writes', d: 'On a company PC: which words are true of this product, the names UK buyers use, five titles, the description with the questions buyers ask, the specifics, the order of the pictures, a 20-second video plan. Nothing is asked of the supplier: the answers are read from the three suppliers\u2019 pages and the pictures of their descriptions.' },
        { k: 'check', t: 'Every word is checked by the same rules', d: 'Red closes Approve until it is changed or the owner says yes to it; amber is for the eye. The title is shown word by word: its place in the 80 characters and what the title loses without it.' },
        { k: 'person', t: 'Change anything, choose the pictures, choose the account, approve', d: 'Then each part is copied into eBay\u2019s listing form. The page itself changes nothing on eBay.' },
        { k: 'auto', t: 'The research row is written into the account\u2019s own sheet', d: 'At approval, into the tab \u201cCPC New Listing Critera\u201d of that account\u2019s Central sheet, each value under its own heading (the accounts\u2019 tabs do not all have the same columns); corrected when the live item number is known.' },
        { k: 'auto', t: 'After it is live', d: 'Its sales, views for every 100 showings beside the account\u2019s middle listing, whether it still carries the approved title, and the next title to try.' }
      ],
      bullets: [
        { h: 'The team\u2019s desk and Management\u2019s overview (owner, 30 Dec 2026)', items: [
          'A lister sees only the listings sent to them that are not finished, each under the account it was sent for. Who may open a file is read from the listing task every time, so a listing moved to another lister moves with it, and nobody else can open, change or submit it.',
          'The account is the one the listing was sent for: a lister cannot change it. The research row goes to that account\u2019s sheet.',
          'A lister changes the title, description, specifics, pictures and price, and submits. A red check stops the submit until it is fixed; only Management can pass a red one, and only Management can put a file away.',
          'The writer: every sent listing is written by the writer before the lister opens it. A lister\u2019s own press (ask for a rewrite) reaches the writer only while Management has \u201cThe writer for the team\u2019s own presses\u201d on; it is off until a company PC runs the writer on a paid key.',
          'A lister is never sent what the writer cost. No figure of profit is kept in a studio file.',
          'Listings sent before 30 Dec 2026 have a file on the desk but are not prepared by themselves: the lister presses \u201cPrepare this listing now\u201d (the portal\u2019s own reading), or Management presses \u201cPrepare the ones that are not prepared\u201d for that lister (with the writer).',
          'Team tab (Management): every sent listing that is not finished, with its lister, its account and where it stands (not prepared, being prepared, the writer is writing, ready, opened by the lister, the lister is working on it, submitted, listed on eBay; the last two before submitted are the lister\u2019s own doing, not the portal\u2019s), and on every prepared listing \u201cready in\u201d: the time from the sending to its first finished text; when each file was last open and how many separate times; which parts were changed; and everything that happened, newest first. \u201cSee this desk as the lister sees it\u201d shows exactly their screen.',
          'A lister whose sign-in is no longer active is marked, with the listings still sitting on that desk.',
          'Switch \u201cPrepare what I send by itself\u201d: on from the first send. Off: the file still appears on the lister\u2019s desk and is prepared at a press.'] },
        { h: 'How a listing is prepared (owner, 30 and 31 Dec 2026)', items: [
          '<b>No picture is built here any more (owner, 31 Dec 2026).</b> Until then the portal built pictures from the supplier\u2019s photos and compared every picture with other sellers\u2019: 232 tried, 61 kept, $21.57 of the writer\u2019s use. The owner ended both: the team makes its own pictures. A press that still asks for one is answered \u201cPictures are made by the team now\u201d. The code stays in the Engine, asleep (<code>LS_BUILD.on</code> false), and the switch \u201cBuild the pictures by themselves\u201d and the picture library are off the page.',
          'The photos shown and read: the main supplier\u2019s gallery, option and description photos, and (owner, 30 Dec) the gallery photos of the hunt\u2019s second and third supplier of the same product, up to four each. The writer is told which ones come from another supplier and leaves out any that show another version. Another eBay seller\u2019s picture is never taken: those are looked at only so that no picture idea repeats one of them. The writer is shown 16 photos of a listing (24 before).',
          '<b>The web beside the given links (owner, 31 Dec 2026).</b> While it writes a listing the writer makes two searches, three at most, for the same product in UK shops outside eBay (Amazon UK and others). From them it takes the names UK buyers and shops use, the questions buyers ask and what they complain of, and how the product is used. A fact that is not a number may fill a specific the suppliers leave empty only when two shops state it of plainly the same product and the photos agree. A size, a weight, a count, any number, a certificate or a safety claim counts only when a supplier states it. No sentence is copied, no brand taken, no shop\u2019s picture taken or rebuilt. eBay and the suppliers\u2019 own sites are not searched. Each line taken is kept with the shop and the page it stood on, in the file under \u201cTaken from the web\u201d (Management only). The writer is given the search only, never a tool that opens a page. Switch: \u201cSearch the web while writing\u201d on the Team tab, on unless switched off.',
          '<b>How the studio speaks (owner, 31 Dec 2026).</b> The studio names no AI product anywhere: what writes is \u201cthe writer\u201d, what builds is \u201ca company PC\u201d. The \u201cLeft out, and why\u201d list on the Keywords step is not shown (the owner: no value); the words stay out of the title all the same.',
          '<b>Speed (owner, 31 Dec 2026): several jobs side by side, on any company PC.</b> Until then one PC took one job at a time and every picture went before the next listing\u2019s writing: 53 of 120 sent listings were written in seven and a half hours. Now a PC runs lanes: four have the Engine read newly sent listings at once and four write (since 1 Jan 2027; one read and three wrote before, and the two picture lanes ended with the building, 31 Dec). Measured on eight listings sent together on 1 Jan 2027: a reading took about 65 seconds and they were read one after another, so the last waited six minutes before its writing could start; a writing took 136 to 171 seconds; the eight were ready 4 to 11 minutes after the sending. Since the night of 1 Jan 2027 the Engine asks the hunt\u2019s second and third supplier in the same moment as the first and counts the keywords side by side (they were asked one after another, after everything else); what a reading brings is unchanged, and its line in the file\u2019s log says where its seconds went. Reading costs a PC nothing (the Engine does it); each writing lane is one writer at work and needs about 300 MB of that PC\u2019s memory. A person\u2019s own request goes first. A job is given to one asker only, so a second PC with the same folder shares the work and none is done twice. A listing the writer could not take just then (its use for the hour ran out) goes back into the line, three times at most. The guard for one UK day is 400 prepared listings (80 before).',
          '<b>The country of origin (owner, 31 Dec 2026)</b> is never filled in by the portal and no country is suggested under the field: not from the supplier\u2019s page, not by the writer, not from the competitor. It stays empty unless a person types one. No country stands in the description either.',
          '<b>No questions for the supplier (owner, 31 Dec 2026).</b> The box is gone: nobody can ask and no supplier answers. Every fact is read from the hunt\u2019s own links only: the stated properties and words of the primary supplier and of the two beside it, the pictures of their long descriptions (opened and read like a document: size tables, materials, care, contents), and the competitor\u2019s specifics and description. What none of them shows is left out.',
          'Somebody who has left (their seat is removed on Staff & accounts) is not shown on the Team tab, and neither is a listing still in their name.',
          'With no picture chosen there is no search-page preview.',
          '<b>Details are wrapped up (owner, 30 Dec).</b> A line says what happened in a few words; the rest waits in a closed box that opens on a click: the Team tab\u2019s \u201cWhat happened\u201d, a file\u2019s own trace, what could not be read, the figures of the writer\u2019s use. An opened box stays open while the page refreshes itself.',
          '<b>What a lister is never shown (owner, 30 Dec).</b> What the background did is Management\u2019s and does not leave the Engine for a lister: the readings and their eBay calls, what could not be read and why, the file\u2019s trace, the writer\u2019s cost. A lister sees the finished listing.'] },
        { h: 'Three suppliers, the task\u2019s details, specifics that add, true counts, days (owner, 1 Jan 2027)', items: [
          '<b>Product step.</b> The hunt\u2019s three supplier links stand side by side as Supplier 1, Supplier 2 and Supplier 3, each with its link and, in a closed box, what that supplier states. Beside the competitor stands the Details box the listing carries in My Tasks, as it is there. No text leaves its own box: the live AliExpress price line wraps inside the card it belongs to, here and in My Tasks.',
          '<b>Manufacturer Warranty (owner, 1 Jan 2027).</b> A click box \u201cNone\u201d stands first under this field, before \u201c1 Month\u201d: eBay\u2019s own spelling where its list for the category has it.',
          '<b>Specifics: every suggestion adds.</b> Under each field stand click boxes: what the second and third supplier state (named), what the competitor\u2019s listing carries, then eBay\u2019s own values for the category (up to 40; all of them where eBay takes only its own): those that stand in the product\u2019s own words first, the rest in a closed box. Every specific eBay has for the category is offered, the optional ones too when there is a value to click. A click adds the value to the field and leaves the others there; a click on a chosen value, or its \u00d7, takes only that one out. A value can be typed and added with Enter. A field is filled by the portal from the first supplier that states it (Supplier 1, then 2, then 3). Where eBay takes one value for a field, several choices are written as one, separated by commas, and a check warns past 65 characters. The country of origin still carries no suggestion.',
          '<b>The listing a file starts from, when the hunt has no eBay link.</b> 22 of 120 sent listings came without one on 1 Jan 2027. The portal then looks, in this order, for our own live listing of the same supplier product, the eBay link an earlier hunt of the same supplier product carried, our own live listing with the hunt\u2019s title, and a listing on eBay UK whose title shares four fifths of its words with the hunt\u2019s title both ways. The card says which it is. An eBay link a hunter adds to the hunt afterwards is picked up by itself within ten minutes. When none is found the card says so, and the category is taken from eBay\u2019s own suggestion for the title so that the specifics still come.',
          '<b>Listings on eBay: how each keyword is counted.</b> eBay\u2019s own count on the UK site with the three filters the team searches with: New, Buy It Now, Returns accepted. (Until 1 Jan 2027 it was counted with no filter and kept for good, so it stood above what the team saw.) Each count carries the time it was taken and opens that very search on eBay at a click. A count is kept six hours; a file that is opened has its counts taken again, right after it is on screen, when they are a day old; \u201cCount again now\u201d takes them this minute. eBay\u2019s own page shows a rounded figure (\u201c21,000+\u201d) and the count moves during a day.',
          '<b>Nothing stays half read.</b> In each ten-minute turn the portal reads up to five files again whose competitor is missing for a passing reason (eBay\u2019s reading allowance for the day was used up, eBay was busy, the listing is a group of options) or whose first supplier link has died (the second and third are then tried), the sent ones first, at most six times a file. With room left in a turn, a file prepared before 31 Dec 2026 is read once more so that what its second and third supplier state is kept, not only their photos. A sent listing that was read and never written goes to the writer. A hunt with neither an eBay link nor an AliExpress link says so on its row: it needs a link from a person. A listing eBay has taken down is not asked for again.',
          '<b>Terapeak\u2019s readings.</b> In each ten-minute turn up to twelve files that lack a reading are visited, in turn: what has arrived is filled in, what is missing is asked for. At most six of the studio\u2019s own requests wait in the reader\u2019s line, so a hunter\u2019s paste is never kept waiting, and nothing is asked while Terapeak has closed its daily door. (Until 1 Jan 2027 a reading was asked for once, at the first pass, and never again: 116 of 121 files had none.)',
          '<b>Days.</b> The Team tab and every lister\u2019s desk carry click boxes All days, Today, Yesterday, 2 days ago \u2026 7 days ago (and Older when there are any), by the UK day the listing was sent, each with its count. The list stands newest first under a heading for each day that says how many were sent, how many are prepared, opened or being worked on, submitted and listed on eBay.'] },
        { h: 'Keywords', items: [
          'Score 0 to 100: 30 parts what Terapeak\u2019s best sellers sold with the phrase, 20 parts sales per click where buyers typed it or we bid on it, 15 parts how often buyers typed it, 20 parts how many different rival titles carry it, 15 parts how few listings compete. An unknown part is left out and the others share its place. Starting values.',
          'Twenty copies of one rival title count once. The score is lowered when only one kind of evidence shows the phrase. A phrase the supplier\u2019s page does not support is held back unless the writer sees it in the photos; a number must stand on the supplier\u2019s page whoever vouches for it.',
          'What buyers type: once a week for each account the portal asks eBay for the report of every search where one of our click adverts was shown (times shown, clicks, sales, last 30 days). It reads a report; it changes no advert. One account every ten-minute turn.',
          'The five main keywords: a search buyers typed stands before a phrase only sellers write. Up to five Terapeak readings a listing, inside Terapeak\u2019s own daily limit.'] },
        { h: 'Title', items: [
          'At most 80 characters, the main keyword first, each word once, no brand, no condition word, no number the supplier does not state, never the title of another seller word for word.',
          '\u201cWaterproof\u201d, in the title or the text: red when the supplier\u2019s own page does not say it; amber when the supplier says it without an IP rating (right for a cover or a fabric; anything electrical needs the rating, or \u201cwater resistant\u201d).',
          'eBay shows a listing for a search only when the title carries every word of that search. So each word is measured by the typed searches it helps to answer: \u201cwithout it the title loses\u201d is the share of those searches\u2019 showings that would no longer find the listing.',
          'A phone\u2019s search page shows about the first 50 characters (sellers\u2019 measurement; eBay prints no figure): two of the five strongest keywords must stand there. The page marks 50, 60 and 80.',
          'A colour or a size that only some of the supplier\u2019s options have is chosen by the buyer: the portal\u2019s own drafts do not spend title room on it. A colour the supplier\u2019s own title and options do not name never enters a draft, however many rival titles carry it.'] },
        { h: 'Pictures', items: [
          '<b>The Pictures step (owner, 31 Dec 2026)</b> has three parts and nothing else: the gallery, what a full gallery shows, and picture ideas for the team. Nothing on it is built, compared or stored: the photos are the supplier\u2019s own, shown from the supplier\u2019s server.',
          '<b>The gallery:</b> the photos the writer chose, ten at most; a person may put on up to fifteen. Under each one stands what it shows and where it lies (\u201cSupplier link 1, photo 4 of its gallery\u201d, \u201cAnother supplier, photo 2\u201d, \u201cpicture 3 in its description\u201d), as a link that opens that supplier\u2019s page. Two buttons under it: <b>Download all pictures</b> (saved to the computer numbered in the gallery\u2019s order, 01 is the main picture; the Engine fetches each one, and only a picture that belongs to that file) and <b>Copy the picture links</b>.',
          '<b>What a full gallery shows:</b> the whole product, the product in use, its size, a close detail and what is in the box. Each is shown with the supplier picture that shows it and where that picture lies. One the gallery lacks is pointed to when a supplier picture shows it (it was usually left out for the text on it), with \u201cPut on\u201d; one no supplier picture shows is named in a line, and the ideas say how to make it.',
          '<b>Picture ideas for the team:</b> six to eight for each listing, covering those five. Each says what the picture shows, how to make it (angle, distance, what the product lies on, the light), what the buyer learns from it, what makes it different from every other seller\u2019s picture, and which supplier photo to start from. \u201cCopy the ideas\u201d takes them all.',
          '<b>Unique pictures (owner, 30 Dec 2026):</b> every picture, and every picture idea, must be like nobody else\u2019s. The writer is shown the other sellers\u2019 pictures before it proposes any idea: each idea says what makes it unlike all of them, or it is left out. Another seller\u2019s picture is never taken. Listings eBay did not return for the main keyword are not seen.',
          '<b>Once a listing is live</b> (the file carries its eBay item number, or its lister has submitted it), every picture stored here for it earlier (built or uploaded) is deleted in the next ten-minute turn, forty a turn. A deleted picture cannot be brought back; eBay holds its own copies by then. The supplier\u2019s photos were never stored.',
          'The day the supplier\u2019s written permission for the photos was recorded is kept on the file.',
          'No text on any photo, 500 pixels at least (eBay\u2019s picture rules; eBay takes 24, the studio 15). The first one is square.',
          'The 20-second video: the studio writes the shots and the words on screen; the video itself is made by hand.'] },
        { h: 'Description, for phone and laptop', items: [
          'Four layouts and ten colours, no script, text of 16 pixels, and eBay\u2019s own short phone text of at most 800 characters, made from the key features.',
          '<b>The eight studio designs (owner, 1 Jan 2027).</b> Beside the four plain layouts stand eight designs as click boxes: Obsidian (black and gold), Candlelight (warm dusk and amber), Cashmere (cream, ink and terracotta), Expedition (canvas, olive and brass), Atelier (workshop slate and copper), Heritage (ivory, forest and leather), Porcelain (white, glass and teal), Monolith (graphite and electric blue). Each is HTML and CSS only, with the device\u2019s own fonts, under 40 KB, so nothing waits to load: the pictures run as a slideshow by themselves, stop under the pointer, and the one whose small frame is pressed is held.',
          '<b>Chosen by itself.</b> The first box takes the design from three things and says why in a closed box beside it: the eBay category (the owner\u2019s two ends: technology is crisp, home and decor are luxury. Phones, computers, sound, cameras, smart home, health, beauty and bath: Porcelain; games: Monolith; jewellery, watches and home decor: Obsidian; lighting and celebration: Candlelight; clothes and the rest of home and furniture: Cashmere; pets: Heritage; sport, camping, garden: Expedition; vehicle parts, tools, electrical: Atelier), the audience read from the category and the title, and the product\u2019s colour (the Colour specific, else the first picture measured, else a colour word of the title). A strong product colour that would fight a design\u2019s own accent moves the choice to the next design (a technology product moves only between Porcelain and Monolith); black, white and grey never move it. The choice and its reason are kept with the file. <b>The default (owner, 1 Jan 2027, after seeing ten real listings in their chosen design):</b> a file made from 1 Jan 2027, 20:45 UK opens with the design chosen by itself until a person presses another design or a plain layout; a file made before that keeps the plain layout it had, so nothing changes under a lister in the middle of one.',
          '<b>The pictures of a studio design.</b> The slideshow is for the listing\u2019s own pictures as eBay holds them: the lister puts the pictures into the eBay draft, copies each picture\u2019s address there and pastes the links into the box (12 at most). Until then the preview runs on the supplier\u2019s pictures and a copy says so. Up to four pictures that explain something (a size drawing, a how-to) may be added as \u201clink | caption\u201d: they stand under the questions with their caption, never in the slideshow, and one without a caption is left out.',
          '<b>Questions and answers in every description (owner, 1 Jan 2027).</b> The writer writes five to eight questions a buyer asks before buying, each answer under thirty words and only from the product\u2019s facts; a question the facts cannot answer is left out. A description keeps eight at most. Listings written before this day keep their three or four.',
          '<b>What a studio design never writes.</b> Nothing the description\u2019s own blocks do not say: no line about delivery, returns, stock or inspection, no country. The parts of the first eight hand-made descriptions that were drawn for one product (a colour chooser, a size ruler, a length bar, a fuse map) are not written.',
          'Questions buyers ask, with their answers, from what buyers of our similar products wrote to us and from the supplier\u2019s facts.',
          'No pictures inside the description unless asked for: eBay\u2019s UK Seller Centre advises against them.',
          'It adds no promise by itself: nothing about delivery speed, UK stock or quality that nobody wrote.'] },
        { h: 'The accounts\u2019 research sheets', items: [
          'One row a listing, filed at approval, written by the Engine through the owner\u2019s Google bridge every ten minutes, three rows a turn. Until the bridge and an account\u2019s sheet are set, rows wait in the portal and nothing is lost.',
          'A value whose heading an account\u2019s tab does not have is left out; an empty value never clears a cell; a column the team keeps by hand (Listing Update) is not touched.',
          'Two columns stay empty because nothing measures them: the sold history of three competitors over 1 day and over 7 days. The second check of his sheet is carried as the portal\u2019s own check only.',
          'A row that fails is tried again at the next turns, six times; <b>Write the waiting rows now</b> starts them again.'] },
        { h: 'The background', items: [
          '<b>Prepare my approved hunts by themselves</b> is off until the owner switches it on. On: every ten minutes up to 3 newly approved hunts are read and written before anybody opens them (the guard for a day stands at 400, sent listings included).',
          'The weekly searches report and the sheet rows run whatever that switch says: they cost no the writer.',
          'The writer\u2019s cost at list price is counted on every file and shown on the front.',
          'An open page asks for news for twenty minutes after the last thing that was started, then stops.'] } ] },

    { key: 'listingCorrections', label: 'Listing corrections', checked: '22 Dec 2026',
      detail: [
        { h: 'Judging a correction backlog', items: [
          'Grouped by lister \u2014 one person with many open corrections is a training problem, not a volume problem.',
          'A correction cannot lapse: it stays open until the draft comes back, the listing goes live, or Management marks it fixed.',
          'If the same correction is raised twice on one listing, the note was not specific enough the first time.'] },
        { h: 'When a correction closes', rows: [
          ['The lister hands it back', 'Leave in draft, or resend here.'],
          ['The listing goes live', 'Or is submitted.'],
          ['It is marked fixed', 'By Management, Ops Head, a Listing Manager or the Team Lead.'],
          ['Until then', 'It stays open \u2014 a correction cannot quietly lapse.'] ] },
        { h: 'Why the page exists', items: [
          'Listings were being sent back and the listers <b>had no way to send them forward again</b>.',
          'One feed judges which new-listing tasks still need correcting: the sheet\u2019s own \u201creturned:\u201d notes from the Go-live desk, plus notes management raises from any task card.',
          'Raising a note does not touch the tasks sheet, but a lister\u2019s <b>resend</b> and sending back a draft that sits at go-live <b>do write it</b>.'] }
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
          'Raising a correction writes only the portal\u2019s own list; a resend, or a send-back from go-live, also moves the listing task.' ] }
      ] },

    { key: 'revisionDesk', label: 'Revision desk', checked: '22 Dec 2026',
      detail: [
        { h: 'What a revision is for', items: [
          'A listing live <b>7+ days with no sales</b> is not a bad product yet \u2014 it is usually title, photo, price or dispatch time.',
          'The advertising rules push the same listing at <b>72 hours</b> and <b>7 days</b>, so the queues overlap by design.',
          'Revising without changing anything buyers see wastes the attempt; the ladder only gives a listing so many.'] },
        { h: 'What queues a revision', rows: [
          ['The nightly qualifier', 'Live <b>7+ days</b>, <b>never sold</b>, not revised in the last 14 days, and no auto-revision in the last 30. It gets a 72-hour deadline. Yaseen Bhai\u2019s and Rabia Masood\u2019s accounts are never queued.'],
          ['By hand', 'The raise form on the same page, assigned to a person.'],
          ['The advertising rules', 'Rule 4 asks for the first revision at <b>72 hours or when \u00a35 is spent</b>, whichever is first; rule 5 for the second at <b>7 days or the next \u00a35</b>. A listing at ROAS 5 or more is skipped. The revision agent builds the SQR campaign, not the portal.'],
          ['The 72-hour archive', 'Lives on the 7-day revision page, not here.'] ] },
        { h: 'Before you decide', items: [
          'The night run stops adding when 25 automatic revisions are open, and tells Management once a day.'] }
      ],
      what: 'One home for listing revisions: the ones the system queued by itself, and the ones a person raises.',
      who: 'Listing leads, Team Lead, Management', source: 'The nightly qualifier and the raise form',
      flow: [
        { k: 'auto', t: 'Every night the qualifier looks for listings that are not selling', d: 'Live seven days or more, never sold and not revised in the last 14 days becomes a revision task on its own, up to 15 a night.' },
        { k: 'person', t: 'Or you raise one by hand', d: 'From the form on the same page, assigned to a person.' },
        { k: 'person', t: 'The revision is done and the listing goes back out', d: 'Its 72-hour archive lives on the 7-day revision page.' },
        { k: 'auto', t: 'The advertising rules push the same way', d: 'Rule 4 hands a listing to the revision agent at 72 hours or \u00a35 spent; rule 5 at 7 days or the next \u00a35. A listing at ROAS 5 or more is skipped, and the agent builds the search-query campaign.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'The auto-queue rule: <b>live 7+ days, never sold, not revised in 14 days</b>. At most 15 a night, and it stops while 25 are open.',
          'The counts and the raise form sit on the same page, so queueing and doing are not two screens.' ] }
      ] },

    { key: 'listingDecisions', label: 'Listing decisions', checked: '22 Dec 2026',
      detail: [
        { h: 'The 20-day call', items: [
          'A listing arrives here on <b>day 14</b> if it has had no sale since day 7. The choices are keep running, revise again, or end the listing.',
          'Check the supplier is alive before ending \u2014 a dead supplier makes any listing look like a failure.',
          'The 7-day and 14-day boards were retired on 20 December because the advertising rules now do that work; do not look for them.'] },
        { h: 'What is live and what was retired', rows: [
          ['Live', 'The <b>final desk</b>, still titled 20-day, but a listing reaches it on <b>day 14</b> with no sale since day 7.'],
          ['Retired 20 Dec 2026', 'The 7-day zero-sale board and the 14-day review \u2014 the advertising rules took over that job.'],
          ['Why retired, not parked', 'A rule that has been replaced is deleted, never left running quietly beside its replacement.'] ] },
        { h: 'Before you decide', items: [
          '<b>End listing does not end it on eBay</b>: it creates a two-day task for a person to do it.',
          'Only listings that went live through the portal are on the ladder; Yaseen Bhai\u2019s and Rabia Masood\u2019s accounts never are.'] }
      ],
      what: 'The final desk for a listing that has had its chances \u2014 the ladder\u2019s last rung.',
      who: 'Management and Ops Head decide \u00b7 Team Lead reads', source: 'The listing ladder',
      flow: [
        { k: 'auto', t: 'A listing climbs the ladder', d: 'Go-live, first revision, second revision, and so on.' },
        { k: 'person', t: 'On day 14 it reaches the final desk', d: 'Only if it has had no sale since day 7. A sale takes it off the ladder.' },
        { k: 'stop', t: 'The 7-day zero-sale board and the 14-day review were retired on 20 December 2026', d: 'The advertising rules took over that job, so those two boards were removed rather than left running in parallel. What remains is the 20-day desk, unchanged.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Only the <b>20-day final desk</b> is live.',
          'A rule that has been replaced is <b>deleted</b>, not left running quietly beside its replacement.' ] }
      ] },

    { key: 'listing', label: 'Assigned listings', checked: '1 Jan 2027',
      detail: [
        { h: 'What a lister is judged on', items: [
          'Entering the Item ID is the step that matters \u2014 everything downstream waits on it.',
          'Every lister is topped up to eleven products at UK midnight; a desk that is empty before midnight means the approved pile ran dry, not that the lister is fast.',
          'No profit figure is ever sent to this screen, so a lister cannot and should not be asked to judge margin.'] },
        { h: 'The gates a listing passes', rows: [
          ['Where products come from', 'The approved pile \u2014 topped up to <b>eleven</b> at UK midnight.'],
          ['The two-stage clock', 'What keeps a job moving rather than sitting.'],
          ['The Item ID gate', 'Entering the number completes the listing task, creates the campaign task for the Advertising Manager and starts the day-7 and day-14 checks.'],
          ['The column names', 'The live sheet\u2019s own, typos included \u2014 this screen only reads them, and correcting them here would break the match.'],
          ['Note from the hunter (1 January 2027)', 'When the hunter left a note for the lister, it stands on the job card: read it before you start.'],
          ['Money', 'No profit, ROI or analysis is sent to a lister. The <b>source price and the intended selling price are shown</b>, because the listing needs them.'] ] },
        { h: 'Before you decide', items: [
          'The top-up deals the oldest approvals first with a two-day deadline, and never deals to Rabia\u2019s or Yaseen\u2019s accounts unless the owner picked them.'] }
      ],
      what: 'A lister\u2019s own workspace: the products handed to them, and the gate they pass each one through.',
      who: 'Listers', source: 'Their own listing work',
      flow: [
        { k: 'auto', t: 'Products arrive from the approved pile', d: 'Topped up to eleven at UK midnight.' },
        { k: 'person', t: 'The lister builds the listing', d: 'With the sheet\u2019s own column names in front of them \u2014 typos and all, because this screen only reads those names and correcting them here would break the match.' },
        { k: 'person', t: 'The Item ID gate', d: 'Once published, the item number is entered \u2014 and that is what starts everything downstream.' },
        { k: 'stop', t: 'Nothing on a lister\u2019s screen is profit', d: 'No profit, no return on investment, no analysis \u2014 the server does not even send those fields, and nothing here works one out from the source price.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'The <b>two-stage clock</b> and the <b>Item ID gate</b> are what move a listing forward.',
          'A lister is never sent profit or ROI here, but does see the source price and the intended selling price, and may open the Order earning calculator.' ] }
      ] },

    { key: 'listingArchive', label: 'Listings archive', checked: '22 Dec 2026',
      detail: [
        { h: 'What it is good for', items: [
          'Reading how a strong listing was actually written, before writing your own.',
          'Settling who did what, with a date, without asking anybody.',
          'If the Engine is down it falls back to your own work \u2014 a short archive does not mean work disappeared.'] },
        { h: 'The rules', rows: [
          ['Whose work', 'Every lister\u2019s, newest first \u2014 the archive is collective, by the owner\u2019s decision.'],
          ['Why collective', 'So a lister can see how the work is done, not only their own.'],
          ['The Mine chip', 'Narrows it to your rows in one press.'],
          ['If the Engine is unreachable', 'It falls back to your own work rather than showing nothing.'] ] },
        { h: 'Before you decide', items: [
          'It loads the newest 1,500 completed rows, not the whole history.'] }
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

    { key: 'pipeline', label: 'Pipeline', checked: '22 Dec 2026',
      detail: [
        { h: 'Reading the board as a manager', items: [
          'A pile at <b>Approved</b> \u2192 listers are the bottleneck.',
          '<b>Listing</b> shows only tasks on your own desk; for everybody\u2019s, open the Listing desk by person.',
          'A pile at <b>CPC research</b> \u2192 Potential CPC nominations waiting for Management, being researched, or waiting for the switch; open the card to see which.',
          '<b>Revision</b> shows only revisions on your own desk; the fleet\u2019s are on the Revision desk.'] },
        { h: 'The six stages', rows: [
          ['Hunted', 'Submitted by a hunter.'], ['Approved', 'Cleared the gate, waiting for a lister.'],
          ['Listing', 'With a lister now.'], ['CPC research', 'Keywords being worked out.'],
          ['Live + campaign', 'The Item ID is in; the campaign may still have to be set.'], ['Revision', 'Being fixed.'] ] },
        { h: 'Worth knowing', items: [
          'A card is a <b>door</b> \u2014 it opens the screen that actually owns that work.',
          'Nothing on this board writes. It is a view of six other places and never becomes a seventh.',
          'A full stage tells you where the next bottleneck is before anybody complains about it.'] },
        { h: 'Before you decide', items: [
          'Each column draws at most 10 cards; read the count, not the cards.'] }
      ],
      what: 'The whole product journey as one board: hunted \u2192 approved \u2192 listing \u2192 keyword research \u2192 live with a campaign \u2192 revision.',
      who: 'Management, Ops Head, Team Lead', source: 'Read-only, from the screens that own each stage',
      flow: [
        { k: 'auto', t: 'Each stage counts what this feed gives you', d: 'Hunted, Approved and CPC research are the company\u2019s. Listing, Live + campaign and Revision hold only <b>your own</b> tasks, so do not read them as the fleet\u2019s backlog.' },
        { k: 'person', t: 'A card is a door', d: 'Press it and the screen that actually owns that work opens.' },
        { k: 'stop', t: 'Nothing on this board writes', d: 'It is a view of six other places, and it never becomes a seventh place where work is done.' }
      ],
      bullets: [
        { h: 'The stages', items: [
          '<b>Hunted \u00b7 Approved \u00b7 Listing \u00b7 CPC research \u00b7 Live + campaign \u00b7 Revision.</b>',
          'A stage that is full tells you where the next bottleneck is before anybody complains about it.' ] }
      ] },

    { key: 'calculator', label: 'Order earning calculator', checked: '26 Dec 2026',
      detail: [
        { h: 'Using it to make a call', items: [
          'Enter the real selling price and the real category \u2014 the fee is banded, so the category changes the answer.',
          'Net profit here is the earning, less the AliExpress cost, less CPC with its VAT. The <b>VAT owed to HMRC is shown separately and is not taken off</b>.',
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
      who: 'Ten roles, listers, hunters, Order Processors and CS included \u00b7 only Management and Ops Head see the fee breakdown and the VAT section', source: 'The owner\u2019s own calculator file',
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
          'And the VAT-to-HMRC section in the sheet\u2019s own convention.',
          '<b>A half penny is rounded up, the way the hunters\u2019 own calculator rounds it</b> (26 December): that calculator was run beside this one on 156,510 sums; the only differences were 15 one-penny roundings, now gone.',
          'The <b>Hunting page works its profit with this same sum</b> (24 December): one formula, held together by a test across every category. A Hunting row opens this calculator filled in \u2014 price, supplier cost, our ad cost per order, title and category.' ] }
      ] },

    { key: 'huntDesk', label: 'Hunting dashboard & intelligence', checked: '1 Jan 2027',
      detail: [
        { h: 'What the page is for', items: [
          'Find what UK drop shippers are selling now, prove a supplier sells the <b>identical</b> product, and know the profit before anyone hunts it.',
          'Selling speed comes from eBay\u2019s own sold count. A listing younger than the window is <b>counted</b> (all it sold, it sold inside the window); otherwise the pace is <b>measured</b> between two readings; until the second reading it is an <b>average</b> since listing \u2014 and every row says which of the three it is.',
          'A rising product with few sellers is the case to act on; a rising product with many is already a price war.',
          'The outcomes tab is the only honest scorecard: what we approved, and what it actually did.'] },
        { h: 'What is on it', rows: [
          ['Opportunities \u00b7 Finished products (opens first, 30 December)', 'The products whose research is complete: a supplier <b>proven</b> to be the same product, with free delivery or Choice; up to <b>three AliExpress links</b>; the market data (Terapeak and the listing\u2019s own sales); and an actual profit of <b>\u00a32 or more</b> at our price. Each stands under the UK day it was finished, newest first, with a line and the day\u2019s count between the days. The same product from another seller is not counted again. A line on top says how many more wait only for their market data. Management sets the number a day in Research status: Off, 200, 300, 450, 600.'],
          ['The day boxes (30 December)', 'All days, Today, Yesterday, the five days before, and any other date. On Finished products a day is the day a product was finished; on the other two lists it is the day its sold count was first read (that is when it came to this page). Sorting by a heading takes the day lines away; the list in its own order has them.'],
          ['Your own link (30 December)', 'Every Supplier cell has a box. Paste an AliExpress product link and press <b>Use</b>: AliExpress is asked for its price, stock and delivery to the UK, it becomes the first supplier and the cost of the row, its own cover photo is searched for up to two more sellers of the same product, and the market data under the row is worked with that cost. If its delivery is charged outside Choice the cell says so, and it gives no cost.'],
          ['Suppliers for this hunt (1 January 2027)', 'At the top of an opened product: the <b>main supplier</b>, <b>Supplier 2</b> and <b>Supplier 3</b>, one under another. Press <b>Supplier 2</b> or <b>Supplier 3</b> under any supplier in the photo proof or the leads to choose it, press again (or Remove) to take it out. Or paste a link in the empty box and press <b>Add</b>; an AliExpress link is read once for its price and delivery. A box nobody chose for takes the next supplier with the same photo by itself. The choice belongs to the product, so every hunter sees it, and it stands under the main supplier in the list as well. It does not change the cost: that is the main supplier\u2019s.'],
          ['Note for the lister (1 January 2027)', 'The box under the three suppliers: which options to list or leave out, sizes and colours, what the pictures must show. It saves by itself when you leave the box. With Finalise &amp; hunt the three suppliers and the note go into the hunt, and the lister reads the note on the listing job. No profit figure goes with it. A choice left unused for 120 days is cleared.'],
          ['Reject and Skip (30 December)', '<b>Reject</b> takes the product out of the system for good: it, and the other sellers of the same product, are not shown, searched or read again. <b>Undo</b> stands above the list for ten minutes. <b>Skip</b> only puts it aside.'],
          ['Opportunities \u00b7 Drop-ship winners', 'UK listings that sold <b>30+ in 15 days or 60+ in 30 days</b> \u2014 or are under 30 days old and on that pace (Rising) \u2014 from sellers <b>under 50,000 feedback</b> (the Criteria figure), any category, never a product of ours. Shown at once; the Supplier cell shows a supplier only when it sells the <b>identical</b> product (Confirmed by eye \u00b7 Same photo). Otherwise it says \u201cNo identical supplier yet\u201d, with a lead to check where there is one.'],
          ['Opportunities \u00b7 All selling products', 'Every UK listing that has sold <b>5 or more</b> and is not ours \u2014 up to 1,000 at a time, the proven ones first, then by how they sell. A product with no identical supplier yet is still shown, with <b>no cost and no profit</b>: only what the supplier may cost at most for the profit bar.'],
          ['Our price (26 Dec)', '<b>We never list under the competitor.</b> Our price is their price + \u00a32 to + \u00a33 (theirs \u00a35.00 \u2192 ours \u00a37.00 to \u00a38.00); both figures are Criteria fields. <b>Their price is what the buyer pays them</b>: the item, and their postage where they charge one (\u00a310.99 + \u00a31.99 post is a \u00a312.98 competitor, so ours is \u00a314.98 to \u00a315.98). Every profit on the page is worked at our price: the Cost & profit cell shows CPC and General at both ends of the band, and one verdict \u2014 <b>\u2713 Pays at + \u00a32</b>, <b>Pays from \u00a3x</b> (the bar is reached only higher in the band), <b>Idea</b>, or <b>Does not pay \u00b7 needs \u00a3x</b>.'],
          ['Ready to hunt (26 Dec)', 'The first figure of the day\u2019s line and the first Narrow box: identical supplier proven, \u00a33+ actual profit at our price, no violation flag, not hunted or skipped. One click lists them with the best profit at the lower price first.'],
          ['Growth, day by day (26 Dec)', 'A closed box under the tiles: one line a UK day \u2014 new selling products, picture searches, photo looks, suppliers proven, and how many of those pay \u00a33+ or are ideas. Written by the engine every hour; kept from 26 December. The day\u2019s line also shows \u201c+N in 24 h\u201d beside the selling products and the proven suppliers.'],
          ['A stopped part (26 Dec)', 'When picture searches, the photo check or the hourly reads stop for 3 hours, or AliExpress is signed out on the office PC, <b>one small line under the tiles</b> names it, and a click opens which part and what to do (30 December: Management and the Ops Head only; until then a large red strip for everyone). The Terapeak line is worked as the page opens, so it leaves as soon as the reader is back; when eBay\u2019s daily number of Terapeak reads is used up it says so, with the time it opens again (about 08:00 UK). When the picture searches <b>and</b> the photo check have both stopped, it is the office PC (asleep, switched off or on battery), said in one line that names the charger: on battery that PC sleeps after 3 minutes, as it did on the night of 26 Dec when its charger lost power at 02:38. A robot check is named only when it came after the last search that was filed. Management also gets one alert a day for each part, between 08:00 and 22:00 UK (the pulse keeps the day\u2019s list, so the next hour does not ring again). A line comes off the moment its part works again: the photo check\u2019s when the check runs, \u201cno picture search\u201d when a search is filed, \u201csigned out\u201d when a search reads AliExpress signed in, the PC\u2019s line when either of its two parts works again; the hourly reads\u2019 line at the next pulse. <b>27 December:</b> the two readers of the Product Hunt page (Terapeak, and the supplier page) are named here too once one has been away an hour, and so is an AliExpress robot check that has waited an hour; they ring through their own bell, once in 6 hours each (see Product Hunt Page, \u201cWho is told\u201d).'],
          ['The table', 'Nine columns that fit the screen at 90% and 100% zoom with nothing cut off: Product \u00b7 Their price \u00b7 Sold, 30 days, Pace \u00b7 Listed, Competitors \u00b7 Seller, Drop-ship \u00b7 Supplier \u00b7 Cost, Profit, At + min, Room \u00b7 Score \u00b7 Decide. \u201cAt + min\u201d sorts by the profit at the bottom of our band; \u201cRoom\u201d by what the supplier may cost at most. Long words wrap downward. <b>The headings stay at the top while you scroll</b>, and an open product keeps a strip of its own figures right under them.'],
          ['Less text', 'The page\u2019s one-line description and its six steps sit behind a small \u201c\u24d8 How it works\u201d beside the title; every explanation on the page is behind a small \u24d8. <b>\u24d8 Rules of this page</b> (beside General / Strict) is the one list of the rules, written from the live Criteria figures.'],
          ['Finalise & hunt', 'On every row and on an open product. One click opens the Product Hunt Page with everything known filled in and both links in Auto-fill; the research runs by itself and the hunt is <b>submitted by itself once every required box is full</b>. If a box is still empty, or the product was hunted before, or a violation warning stands, it stops and says exactly what is needed. A product marked \u26D4 Violation risk is not sent at all.'],
          ['Violations', 'Every notice eBay has sent any of our accounts, sorted by cause: what was removed, eBay\u2019s own reason, how often, and <b>how to stay safe</b>. The same panel is on the Product Hunt Page and on Hunt approvals.'],
          ['Violation marks', '<b>\u26D4 Violation risk</b> (red) = like something eBay removed from us, or a kind eBay does not allow: knives and blades, recalled goods, police and emergency lights, counterfeits, famous brands. It leaves every list and every count, its sold count is never read, and it stands only in the red \u201cViolation risk\u201d box. <b>\u26A0 Care</b> (amber) = a protected word in the title, or goods that need safety papers (baby, electrical, cosmetics): still shown, with a lower score.'],
          ['Research status', 'A closed box under the tiles: eBay calls used today, when the scan, the sold-count reads, the shop reads and the picture search last ran, how many suppliers are proven, the automatic photo check\u2019s last run and its daily self-test, whether AliExpress was signed in on the office PC when it last read, and the parts that stopped. Since 28 December also the picture searches of this hour and the hour before, how many listings a minute they take, how many are next in line, and AliExpress\u2019s calls and refusals today. Management sees five boxes there, <b>Listings a minute: Rest, 2, 4, 6, 8</b>; a click changes the pace from the next round.'],
          ['Market data under every row (28 Dec)', 'Open any row, with or without a supplier: under the proof and the profit stands <b>Market data</b>, the same reading the Product Hunt Page gives \u2014 Terapeak for the row\u2019s keyword (sold, average price, sellers, sell-through, the 30-day, 90-day and 2-year pictures, the best sellers), this listing\u2019s own sales, the competition and the life-cycle answers. A reading kept from the night or from an earlier look is drawn at once with its time; when it is older than a week, or there is none, a fresh one is read while you look (about 15 to 40 seconds) and the card fills in by itself. When the Terapeak reader is off the card says so. A reading up to a week old is shown as it is; an older one is read again (30 December). The <b>decision graphs</b> under it are drawn for the owner alone since 30 December: the hunting staff see the brief without them.'],
          ['Read ahead by night (28 Dec)', 'In Research status: how many products had their market data read last night and how many are waiting. Management sees five boxes, <b>Off, 60, 150, 300, 600</b> \u2014 the number read each night.'],
          ['The page updates itself (28 Dec)', 'The page used to show what stood when it was opened until somebody pressed Refresh. It now asks again <b>every two minutes</b> while it is on screen. The <b>live line</b> under the day\u2019s figures (green dot, the time, picture searches this hour and in 24 hours, queued, products with a proven supplier, look-alikes waiting for the photo check) is replaced each time; the winners are replaced each time; the whole board is asked for again whenever a supplier was proven or judged since the last look, and at least every ten minutes. Nothing is redrawn under a hand: a row that stands open, a box being typed in, marked text or a search keeps the list as it is. A page nobody touched for half an hour asks every ten minutes. A red dot means the picture searches are resting or AliExpress has paused them.'],
          ['Sorting', 'Every heading of every list on this page sorts on a click and shows an arrow. A heading that holds two or three words (Sold \u00b7 30 d \u00b7 Pace) sorts on the word clicked. The first click on Price, Cost, Listed, Competitors and Seller goes <b>lowest first</b>; on Sold, Pace, Profit, Drop-ship and Score <b>highest first</b>; a second click reverses; \u201cList order\u201d puts the list back. On the product lists and on Keywords the <b>whole list</b> is sorted, not only the rows on screen, and the choice is remembered.'],
          ['Narrow boxes', 'Supplier changed \u00b7 Supplier proven \u00b7 Awaiting supplier \u00b7 Picture match to check \u00b7 Ready to hunt \u00b7 Pays \u00a33+ at our price \u00b7 Pays already at + \u00a32 \u00b7 Proven in 24 h \u00b7 New in 24 h \u00b7 Ideas \u00b7 Pays on CPC \u00b7 Pays on General \u00b7 Locked drop shipper \u00b7 Drop-ship seller \u00b7 Winner \u00b7 Rising \u00b7 Listed in 30 days \u00b7 Under 5,000 competitors \u00b7 Found this week \u00b7 No violation flag \u00b7 Needs care \u00b7 Violation risk \u2014 each with its count. \u201cDownload this list\u201d saves the list as it is sorted and narrowed.'],
          ['The detail (click a product)', 'A strip of the product\u2019s figures that stays under the headings. Photo proof: the eBay photo beside each identical supplier\u2019s photo, then the leads to check, each with <b>\u2713 Same product</b> and <b>\u2717 Not the same</b>. Four boxes \u2014 profit by both routes at our price (with the price that reaches the bar), what each price leaves from their own price upward (never under it), demand, the seller with the three drop-ship signs \u2014 and <b>the seven score parts beside them</b>. Every AliExpress page read is in a closed box underneath.'],
          ['What AliExpress itself says of a supplier (29 December)', 'Read through the connection and shown on the supplier\u2019s card and in the supplier table: the <b>store\u2019s rating</b> out of 5, the <b>stock of every option</b> (how many options, how many are sold out or low, the smallest stock), the <b>country the parcel leaves from</b>, and the <b>orders trend</b>: the sold count, price and stock are noted once a day, so the trend line starts from 29 December and grows by a day each day.'],
          ['Supplier changed (29 December)', 'When a proven supplier\u2019s price moves by 10p and 3% or more, or it goes out of stock, comes back, or is taken off sale, the row says so for <b>7 days</b> with the old and the new figure. The box <b>Supplier changed</b> lists those rows. The tab \u201cWhat the AliExpress API adds\u201d is closed: everything it promised is now on the rows and cards themselves.'],
          ['Proof check', 'Management, Ops Head and Team Lead: the picture matches nobody has looked at yet, best sellers first, both photos side by side. \u201cSame product\u201d makes the supplier proven by eye, and the row is costed from then on; \u201cNot the same\u201d removes it for good. The automatic photo check on the office PC looks three times an hour at the listings where a look-alike would pay if it is the same product, each look-alike once, and files only what it is sure of; its looks are marked as the checking agent\u2019s and never replace a person\u2019s.'],
          ['New & selling', 'UK listings first listed in the last 60 days that already sell: <b>50+ sold</b>, and the promising <b>10\u201349 sold</b>. Boxes: drop-ship sellers only \u00b7 on the winning pace. <b>Demand building</b>: the keywords where several listings under 6 weeks old, from different sellers, are selling at the same time \u2014 the early sign of a product whose demand grows over the coming 2 to 8 weeks.'],
          ['Deep research', 'A hunter types 8\u201310 keywords; each is searched on eBay UK, the best 40 listings\u2019 sold counts read, its Terapeak graphs queued and its listings\u2019 suppliers searched first. At least 10 products a keyword where eBay has them, no upper limit.'],
          ['Seasons', 'A countdown to every UK selling date (Valentine\u2019s, Pancake Day, Mother\u2019s Day, Easter, Father\u2019s Day, the summer holidays, back to school, Halloween, Bonfire Night, Black Friday, Christmas, New Year, Ramadan, Eid, Diwali) with the day a listing must be live by, and Chinese New Year as a supplier-closure warning. Then the UK buying year month by month: seven product ranges and about 32 keywords a month, each with its Terapeak figures and graphs and the UK listings that sell, winners marked. The month to hunt is two ahead.'],
          ['Keywords', 'Every keyword with where it came from (a hunter, the season calendar, mined from winners, approved hunts), its competitors and its best score; click boxes for each kind.'],
          ['Sellers', 'The UK sellers under the big-seller ceiling that hold a winner or a rising listing, with their feedback, winners and best products, and their <b>profile</b>: how many listings, how many top categories, what share promises slow delivery, a drop-ship score out of 100, and <b>Locked</b> once their own shop has shown the signs. Watch (their shop is opened every week and their listings are read first), Open shop now (one eBay call), Ignore, or add a seller by name or shop link.'],
          ['Watchers', 'Competitor stock and pace, search-result changes, our own seasonal calendar by category, bundle ideas from our orders.'],
          ['Outcomes & KPIs', 'The hunters\u2019 four KPIs against target, the hunter-to-hunter table, and what our hunted listings went on to sell.'],
          ['The wide view for a hunter (28 December)', 'Owner: \u201cgive him everything my page shows on the two hunting pages; only the working of the calculation stays with management\u201d. A Product Hunter whom Management or the Ops Head switches on (a click box with their name, at the foot of <b>Criteria & weights</b>) sees this page as the Team Lead does: the <b>Proof check</b> tab, <b>every hunter\u2019s line</b> in Outcomes & KPIs, and the keyword <b>Pause / Activate</b> buttons. It never opens the fee lines (they see the final profit, as every hunter does), the Criteria, or the Engine\u2019s speed boxes. The Engine checks it on every call; the names are kept in the database. Since the night of 28 December they also have <b>My desk with the team table</b> (counted from the Engine\u2019s own copy of the Hunting sheet) and, in the sidebar, <b>Hunt approvals</b> and <b>Revision returns</b> with every hunter\u2019s cards: to read, never to decide. The list \u201cApproved \u00b7 to send\u201d stays with Management and the listing desk.'],
          ['Free delivery or Choice only (28 December)', 'Every AliExpress reading carries what its delivery to the UK is, in AliExpress\u2019s own words: <b>Choice</b> with its fee and the basket from which it is free (\u00a31.99, free over \u00a38), <b>free delivery</b>, a <b>charge</b> (\u201c+ \u00a35.63 delivery\u201d), or <b>delivery not read yet</b>. The page\u2019s live line counts them. A proven supplier that charges delivery outside Choice gives no cost: the row says \u201cno cost yet: the identical supplier charges delivery and is not Choice\u201d.'],
          ['Management only', '<b>My desk</b> and <b>Proof check</b> (Management, Ops Head, Team Lead) and <b>Criteria & weights</b> (Management, Ops Head). A hunter does not see these boxes (owner, 24 December). A hunter\u2019s own revisions and supplier-link requests still reach them: the nav badge, and a strip above the tabs with a button to My hunts, Sourcing or My tasks.'],
          ['Sold counts', 'eBay\u2019s own counter. A listing with options has <b>every option added up</b> (until 24 December only one option was counted). <b>120 are read each hour</b> \u2014 44 at minute 13 and 76 at minute 47, about 2,880 a day (it was 44 an hour until 25 December). 4 in 10 are second readings, which turn a count into a measured pace; the rest are first readings. <b>Since 25 December they follow eBay\u2019s own search ranking</b>: of listings in the first 30 places of a search, more than half had sold 5 or more; of unranked listings under 15 days old, 2 in 3,493 had.'],
          ['Merged 19 Dec 2026', 'Hunting intelligence became tabs on this page; the old address redirects here.'] ] },
        { h: 'How the supplier is found \u2014 the picture search', items: [
          'Since 28 December the Engine asks AliExpress itself, through the company\u2019s <b>AliExpress connection</b>: the listing\u2019s eBay photo is searched, each find is read live, and a find that carries the very same photo (0.99 of 1, at most 3% of the picture different) is the identical supplier. Its own cover photo is then searched too, which brings the other sellers of the same thing. <b>4 listings every minute</b> (28 December, ten times the 4 every ten minutes it started with; Management can set 0 to 8). The first 4 look-alikes with another photo go to the automatic photo check and give no cost until it says Same. The identical suppliers on the board are read again every <b>three days</b> for price, stock and delivery (30 December; once a day before), so the calls go to new products. <b>Three links are enough</b>: a product with three usable suppliers is searched no further, and a photo already searched is never searched again.',
          'The lines below on the office Chrome hold only while no AliExpress account is connected.',
          'The reader in Hasib\u2019s signed-in Chrome drops the eBay photo on the camera box of AliExpress\u2019s search bar \u2014 AliExpress\u2019s own search by image \u2014 and reads the first results.',
          'Each result\u2019s photo is compared with the eBay photo. Two proofs make a supplier <b>identical</b>, and only an identical supplier gives a cost (owner, 25 December): <b>Confirmed by eye</b> \u2014 a person looked at the two photos and pressed Same product, or the automatic photo check compared them and was sure; <b>Same photo</b> \u2014 the two pictures are under 12% apart, so the seller is using the supplier\u2019s own photo.',
          'A <b>picture match</b> \u2014 found by picture in the first 6 places with the titles half alike or more \u2014 is the likeliest supplier but <b>not a proof</b>: on the live board several such pages were another model of the same kind of product, at several times the eBay price they stood under. It is shown as \u201cPicture match \u00b7 to check\u201d, gives no cost, and waits in the Proof check for a look.',
          '<b>Pack size to check</b>: when the eBay title sells a pack (\u201c16 pcs\u201d, \u201cpack of 6\u201d, \u201c36 pair\u201d) and the identical supplier\u2019s page does not name that pack, the price read there is not the price of what the listing sells \u2014 the supplier is shown, but no cost and no profit until the same pack\u2019s price is read.',
          'Everything else is a <b>lead</b> too: a look-alike found by picture (titles a quarter alike, or photos under 22% apart), a page found by words, or a supplier our team already uses for a similar product. A lead is listed apart to be looked at, <b>never costed and never copied into a hunt</b>. Found by picture but the titles disagree = a different product: never shown.',
          'A reading someone marked <b>Not the same</b> never counts again, whatever the pictures say; \u201cundo\u201d takes a look back.',
          'Up to three suppliers are kept for a listing: same-photo ones first, then the established ones (4.3+ rating, 300+ sold).',
          'When the picture search finds nothing, the search by words is used. A page found by words is kept only when <b>its own title carries half or more of the eBay title\u2019s words</b>; it is then a <b>lead to check</b>, not a proof, and gives no cost. A page whose title does not agree is <b>not filed, never shown and never gives a cost</b>: the listing waits for its picture search. (Owner, 25 December: a ring and a bracelet had been filed for a heated blanket, because the search in words took the best-selling cards on the page whatever they were.)',
          'The reader takes from a search in words only the cards whose title carries four in ten of the words searched for, the best agreement first. Readings filed before 25 December are judged by the same rule, and are measured once so the lists stop counting them; nothing is deleted.',
          'A supplier that was read by words before 24 December is searched again by picture.',
          'One search every 10 minutes (faster trips AliExpress\u2019s slider check). Order (26 December): shortlisted first, then Deep-research keywords, then <b>by what a search is worth</b> \u2014 the room for profit at our price (what the supplier may cost at most, against what our suppliers cost on average), the selling pace, winners, and a seller one of whose listings is already proven or who is a locked drop shipper go ahead; a big store goes behind. A listing handed out three times in a day without an answer waits until tomorrow.',
          '<b>The automatic photo check</b> (version 2, 30 December) runs on the office PC at :15, :35 and :55, with no browser and no approval. It takes up to <b>40 listings</b> a run, only those where a look-alike would leave a profit if it is the same product, and puts the listing and up to four look-alikes on one picture. <b>Same</b> is filed only when two separate looks both say it; <b>Not the same</b> drops the look-alike; any doubt is marked as looked at and waits for a person. No picture is looked at twice by it. It stops for the day when the number of finished products is reached or enough are waiting to be finished. Once a day it tests itself on 12 pairs with a known answer, each from a different listing; if it calls a different product the same, its \u201cSame\u201d answers are held back until a test passes, and Management is told. (On 29 December one plastic key tag, refused by a person for something the photos do not show, had stopped every \u201cSame\u201d for a day: one listing alone can no longer do that.)',
          'The reader says with every filing whether AliExpress was <b>signed in</b>: a signed-out Chrome reads a guest\u2019s prices, so it is named as a stopped part until someone signs in. It reads the page\u2019s own words, shown or hidden: in a narrow window AliExpress hides its header words, and on the first night (26 Dec) the reading said \u201csigned in\u201d of a signed-out Chrome. The reading is taken from the page that was just read (the hidden frame, fresh for each search), not from the reader\u2019s own tab: that tab can be hours old and still show the header of before a sign-in. A filing from an older copy of the reader\u2019s page code, still held by an open tab, is not believed; until a new reading arrives the status box says \u201cnot known yet\u201d.',
          'A slider or robot check is never touched: the picture searches pause 10 minutes until Hasib slides it in his Chrome. A hunter\u2019s own Auto-fill is still read during that pause (26 December): the supplier page answers while the search page shows the check. Only a check met by an Auto-fill read itself holds the Auto-fill reads too.'] },
        { h: 'How the profit is worked \u2014 the company calculator', items: [
          'It is the sum of <b>Tools \u2192 Order earning calculator</b>, the same one the hunters work on, held to it by a test across every category and run through to its last line, the <b>actual profit</b>: the category\u2019s banded final value fee, the per-order fee (10p or 30p up to \u00a310, 40p above), 0.35% regulatory, 20% VAT on all of it; less the supplier cost; less the advertising; less the VAT due to HMRC. The owner\u2019s own line is pinned in the test: \u00a329.99 in Clothes at 11.9%, supplier \u00a313.89, CPC \u2192 \u00a36.97.',
          '<b>Cross-checked against the hunters\u2019 own live calculator</b> (26 December): its app was read out of its own database and run beside the engine on 156,510 sums (47 categories \u00d7 prices \u00d7 costs \u00d7 both routes). Fee tables: identical. Order earning: identical. Actual profit: 15 sums were one penny out, each at an exact half penny, because the calculator rounds a half penny up and the engine did not; the engine and the Tools calculator now round its way and all 156,510 agree. Click cost on the live calculator: \u00a32.',
          '<b>The price is ours, never theirs</b> (owner, 26 December: \u201cwe will not play below the competitor \u2014 we compete \u00a32 to \u00a33 higher\u201d): the profit is judged at their price + \u00a33 and shown at + \u00a32 as well; the profit at their own price is printed only for comparison. \u201cThe bar is reached from \u00a3x\u201d is the calculator\u2019s own price-for-profit, and \u201cthe supplier may cost at most\u201d is the dearest penny at which the calculator still shows the bar at our top price \u2014 both exact, neither an estimate.',
          '<b>Two routes, both shown</b> on every proven product: <b>CPC</b> \u2014 click ads at the Criteria cost per order (\u00a32 before VAT) and no promoted fee; <b>General</b> \u2014 promoted listings at the Criteria rate (10%) and no click cost. The better of the two is the product\u2019s profit and is marked.',
          '<b>Hunters see</b> the eBay price, the AliExpress cost and the actual profit by each route \u2014 what their own calculator shows them. <b>Management and Ops Head</b> also see every fee line, the order earning, the net and the VAT to HMRC, for both routes.',
          '<b>The bar is not absolute</b> (owner, 25 December): \u00a33 actual profit passes; from \u00a32 up to \u00a33 a product whose demand is proven (a winner, rising, or on the target pace) is shown as an <b>Idea</b>; under \u00a32 it is flagged. Both figures are Criteria fields (Strict: \u00a34 and \u00a33).',
          'The category comes from the listing\u2019s eBay category, else from its title by the calculator\u2019s own rules, else the first category; the detail says which, and a row whose category did not come from eBay says <b>category assumed</b> (16 of 1,000 rows on 26 December).',
          'Supplier cost = the price read on the page of the <b>identical</b> product, delivered to the UK \u2014 the cheapest identical supplier, with the dearest beside it where there are several. <b>Nothing else gives a cost</b>: no estimate, no look-alike, no supplier of a similar product. Until a supplier is proven the row says what the supplier may cost at most.',
          'The detail works the sum again in the browser with the calculator\u2019s own function, at our price, and says whether the two are equal to the penny; \u201cOpen in the calculator\u201d opens it filled in.',
          'The fee tables are eBay UK\u2019s \u201cSelling fees for business sellers\u201d page (last updated by eBay 1 December 2026; compared with the calculator on 25 December: every rate equal). The office PC reads the date eBay prints on that page once a day; when eBay changes it, the status box says so and Management gets one alert.'] }
      ],
      what: 'What UK drop shippers are selling now, the identical supplier proven by picture, and the actual profit by the company calculator by both routes \u2014 with the hunters\u2019 own board, one page since 19 December.',
      who: 'Hunters see the research tabs \u00b7 Management, Ops Head and Team Lead also see My desk, Proof check and the AliExpress API tab \u00b7 a hunter given the wide view sees the same three and every hunter\u2019s line \u00b7 Management and Ops Head set the Criteria and see the fee lines', source: 'The hunt store and the Engine\u2019s market scans',
      flow: [
        { k: 'auto', t: 'The page opens on Opportunities \u2192 Finished products', d: 'Management and the Ops Head see the summary tiles first (30 December; nobody else is shown them). Then one line of the day\u2019s figures, then the list, then the growth and status boxes. Each figure is a click into its view. The winners draw first (the copy kept on your device at once, the fresh list about a second later); the board\u2019s own figures fill in under them. The lists are rebuilt every three minutes; the total of UK listings tracked is counted once in twenty minutes. A freshly started engine does not read our own figures and the index of what we list from the database again: it starts from the copy the hourly run leaves in the fast store (used while it is under two and a half hours old; without one it reads the database as before).' },
        { k: 'auto', t: 'Every hour at minute 13 the scanner searches up to 8 keywords on eBay UK', d: '18 until 28 December: the scan and the shop reads added about 18,000 listings a day, 2,000 to 2,800 could be read and 204,735 were waiting. UK-located listings only. New hunter keywords first, then this month\u2019s and the next two months\u2019 season keywords (kept fresh every 3 days), then never-scanned ones, then keywords that scored 50+ (daily), the rest weekly (a keyword whose first two scans found nothing worth scoring also goes weekly). The \u201cnewly listed\u201d search runs once a week per keyword.' },
        { k: 'auto', t: 'Then up to 44 sold counts are read, and up to 100 more at minute 47', d: 'How many depends on what the team used: the jobs share evenly what is left of eBay\u2019s day after the team\u2019s part, so they slow down on a busy day and catch up at night. The second run reads sold counts only, and four times a day it also re-works every seller\u2019s profile from the listings held. Second readings (4 in 10): shortlisted listings every day and a half, a listing with 15+ sold a day after its first reading when it sells two or more a day and after three days when it is slower, known sellers every 3.5 days, the rest weekly. A listing whose last measured pace was nought waits 14 days, a shortlisted one 3.5 (28 December: 314 of 642 second readings had found no new sale); what that saves goes to first readings. First readings, each at least 15 days after listing: shortlisted; locked sellers\u2019 ranked listings; drop-ship-size sellers in eBay\u2019s first 30 places; big sellers in the first 30; a locked seller\u2019s own shop; places 31 to 60; unranked last. One in five of them is kept for listings 6 to 15 days old that already rank in the first 30. Since 28 December half of an hour\u2019s first readings go first to the listings <b>Terapeak itself named as a keyword\u2019s best sellers</b> (every Terapeak read hands over its 50 best sellers with their units sold in 30 days, at no eBay call) and that we hold unread, most units first. A violation-risk title is never read. A listing with options has every option added up.' },
        { k: 'auto', t: 'Then four drop-ship sellers\u2019 shops are opened', d: 'One eBay call each (96 a day; eight an hour from 25 to 28 December): the shop\u2019s own listing count, categories and delivery promises make the seller\u2019s profile, and up to 200 of their UK listings we do not hold join the tracker (the whole page the call paid for; 60 until 28 December). A listing we hold that is still in the shop is marked seen again, so it does not fall off the lists while it is on sale. Watched sellers first, then sellers with a winner, then the sellers whose held listings show the signs; a big shop is read a page further each time; an ignored seller never.' },
        { k: 'auto', t: 'The automatic photo check runs three times an hour on the office PC', d: 'A hidden Windows task (hi_eye.py) at :15, :35 and :55, no browser and no approval: up to 40 listings a run, each with up to four look-alikes on one picture, only those that would pay if identical, each looked at once; Same only when two looks agree; a self-test once a day; the date on eBay\u2019s fee page read once a day. (30 December; before that 60 single pairs a run.)' },
        { k: 'auto', t: 'Every hour at minute 47 the pulse runs', d: 'From our own tables only, ahead of the call budget: it writes the UK day\u2019s growth line and names any part that stopped \u2014 the office PC (no picture search and no photo check for 3 hours), no picture search for 3 hours, the photo check not run for 3 hours with pairs waiting, the hourly reads late, AliExpress signed out, or the photo check failing its own test. The page shows Management and the Ops Head one small line that opens on a click; Management gets one alert a day per part, 08:00 to 22:00 UK.' },
        { k: 'auto', t: 'Once a night (02:13 UK) keywords are mined from the winners\u2019 titles', d: 'Two- and three-word phrases carried by 3+ winning listings from 2+ different sellers, never a brand, at most 25 a night. A mined keyword scanned three times that never found a 45+ listing switches itself off.' },
        { k: 'auto', t: 'Our own products are removed', d: 'Every candidate is checked against every title we have ever listed on any account (live or ended) and every approved or pending hunt \u2014 3,000 an hour, round and round. Since 25 December the hourly run also checks, in one pass, every UK listing the board can show that is not yet marked ours, and marks the ones that are. The board trusts those marks while they are under two and a half hours old; when they are older, every engine checks for itself \u2014 the rule never rests on a job that did not run.' },
        { k: 'auto', t: 'AliExpress is searched by picture, every minute', d: 'Through the company\u2019s AliExpress connection, 6 listings a minute, two at a time, every minute of the hour but :43 (28 December, evening; 4 a minute that afternoon, 4 every 10 minutes that morning). The order is worked out once in ten minutes and kept; a listing AliExpress did not answer for goes back and steps aside after three tries in a day. A hunter\u2019s own Auto-fill goes first: the round waits. Order (28 December, evening): shortlisted, Deep-research keywords, then <b>the rows the Opportunities list shows, in that list\u2019s own order</b> (a winner before a rising one, then by what it sold in 30 days), then every other listing by what a search is worth (room for profit at our price, pace, proven or locked sellers ahead, big stores behind). Before that evening the whole queue went by what a search is worth, so a best seller under \u00a33 waited behind dearer listings for days. While no account is connected the office Chrome does it: one every 10 minutes.' },
        { k: 'auto', t: 'A row that was never searched is searched when it is opened', d: 'Opening a row whose photo has not been through AliExpress\u2019s picture search starts that search at once, as a person\u2019s own search: it goes ahead of the round, takes about half a minute (29 seconds when first measured) and the row redraws itself with what was found. Once a day a listing; never into a pause by AliExpress (the page then says until when).' },
        { k: 'auto', t: 'Products are finished, day and night', d: 'Every five minutes (30 December) the Engine looks at the products with a proven supplier and a profit. One that has its links and its market data is marked finished and stands on the page. One that lacks links is searched for more (up to five a round); one that lacks Terapeak or the listing\u2019s sales gets that one read in the queue, at most six waiting. It stops at the day\u2019s number (450 unless Management clicks another). A Terapeak read of a keyword is used for every product with that keyword. The products that still wait stand at the end of the finished list as <b>Next in line</b>, in the order they are taken (30 December).' },
        { k: 'auto', t: 'Market data is read ahead by night', d: 'From 00:10 to 06:50 UK, every five minutes, Terapeak and the listing\u2019s own sales history are read for the products on the page and kept 45 days: two Opportunities rows, then one competitor of a listing of ours (where the Market data box already found one), then one other selling product, round and round; a listing read or researched in the last 3 days is skipped. 150 a night unless Management clicks another count (Research status: Off, 60, 150, 300, 600), and since 1 January never more than the portal\u2019s own share of Terapeak: 6 reads an hour, 100 a day. It stands back while products wait to be finished. No eBay call is made; the reads run on the office PC\u2019s Claude plan, so they need that PC awake and the Terapeak reader on. The day\u2019s 40 background reads keep their own allowance.' },
        { k: 'auto', t: 'Terapeak is read in the background', d: 'Up to 40 a day, 3 waiting at once, inside the portal\u2019s own 100 reads a day and 6 an hour (1 January), a hunter\u2019s paste always first: Deep-research keywords, this month\u2019s and the next two months\u2019 season keywords, the best keywords. The night\u2019s reads (above) are counted apart. Every read is kept 45 days under its keyword and its listing, for the Market data card.' },
        { k: 'person', t: 'A hunter sorts, narrows, opens the detail, shortlists or presses Finalise & hunt', d: 'Finalise & hunt opens the Product Hunt Page filled in and starts its research; only the links of identical suppliers travel with it. The hunt submits itself once every required box is full; otherwise it says which boxes are still empty.' },
        { k: 'person', t: 'Management reads My desk and sets the Criteria', d: 'Every hunter at once; the big-seller ceiling and the minimum profit are Criteria fields. The sales bar is the owner\u2019s.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>UK only</b>: listings located outside the UK are never scanned, shown or kept (owner, 22 December).',
          '<b>Never a violation risk</b> (owner, 25 December): every product is judged against the notices eBay has sent us. The notices are read from eBay every hour on every account, and a new case joins the judgement by itself within about an hour.',
          '<b>Never a product we already list</b>: a title 60%+ alike to anything we have listed or hunted is hidden everywhere on this page.',
          '<b>The sales bar</b> (owner, 24 December): 30+ sold in 15 days or 60+ sold in 30 days. Rising = under 30 days old, 8+ sold and selling 2 or more a day.',
          '<b>Drop shippers, not huge sellers</b>: a seller with 50,000 feedback or more is a big seller (Criteria: \u201cBig seller above\u201d) and is left out of the winners and the Sellers tab. The drop-ship score (0\u2013100) reads the feedback count, the brand, the Top Rated badge, the delivery promise and whether the identical product is on AliExpress; 55+ shows the Drop-ship badge.',
          '<b>Only suppliers with free delivery, or AliExpress Choice</b> (owner, 28 December: \u201ctarget only the suppliers that give free delivery in Choice, or free delivery outside it\u201d). Choice is told from AliExpress\u2019s own delivery answer (its Choice carrier, \u00a31.99, free in one basket from \u00a38). A supplier that <b>charges delivery and is not Choice</b> gives no cost and no profit, is never the picture match a sum is worked on, is listed after the others and is not counted among the proven. <b>The delivery charge is not added to the cost</b>. A supplier whose delivery is not read yet keeps its cost until the reading comes: the proven ones are read first (24 every ten minutes), then the picture matches not confirmed yet (4 to 8 a minute, the newest first; two questions a listing at the search itself).',
          '<b>The supplier must be the identical product</b> (owner, 25 December): confirmed by eye, or the same photo. <b>Only an identical supplier gives a cost and a profit</b>, and only at the price of the same pack; a picture match nobody has looked at, a look-alike, a page found by words or a supplier of a similar product is a lead to check and is never costed or copied into a hunt.',
          '<b>The profit is the company calculator\u2019s actual profit</b>, to the penny, by both routes (CPC and General); there is no separate fee setting on this page. Hunters see price, cost and actual profit; the fee lines are for Management and Ops Head.',
          '<b>We never sell under the competitor</b> (owner, 26 December): our price is their price + \u00a32 to + \u00a33 (Criteria: \u201cOur price: their price + \u00a3 from / to\u201d). Their price counts their postage where they charge one. Every profit, every \u201csupplier may cost at most\u201d and the picture-search order are worked at our price.',
          '<b>\u00a33 is the bar, not an absolute</b>: it is judged at their price + \u00a33; \u00a32 to \u00a33 with proven demand is shown as an Idea (Criteria: \u201cIdea from \u00a3\u201d).',
          '<b>The machine runs without approvals</b> (owner, 26 December): the photo check, the growth line and the alerts need nobody. Three things only a person can do, and each is named in the small line under the tiles when it is needed: slide an AliExpress robot check, sign in to AliExpress, wake the office PC.',
          '<b>The product is always presented</b>: a UK listing with 5+ sold that is not ours is on the board even before its supplier is proven \u2014 with no cost. Near-identical listings fold into one (\u201c+N alike\u201d).',
          '<b>The drop shipper\u2019s signs</b> (owner, 25 December): sells across several top categories, lists hundreds of items, and promises delivery from 4 working days or later on most of them. A seller is <b>Locked</b> when a read of their own shop scores 65+ with the slow-delivery sign and one of the other two.',
          'Keyword chips are built from the rows at the chosen score, each with its count \u2014 a chip never opens an empty table.',
          'Eligible for a supplier search: UK, sold count read, not ours, and score 45+, or a drop-ship-size seller\u2019s listing with 30+ sold that sells 2 a day or was listed within 30 days, or a Deep-research keyword with 3+ sold, or new (under 60 days) with 10+ sold, or \u2014 since 28 December \u2014 any listing that sells 5 or more (everything \u201cAll selling products\u201d can show).',
          '<b>The sum on a picture match is not a proof</b> (28 December; owner: \u201ctake the lowest-priced matches that meet our criteria, work your calculations on them and present them\u201d). A row with no proven supplier shows, in a dashed box headed \u201cIf the picture match is the same product\u201d, the cheapest AliExpress listing its picture search found that delivers to the UK and sells the same pack (one at 4.3 stars with 300 sold goes before one that is not), its price, rating, units sold and delivery time, and the profit the company calculator gives at our two prices. It counts nowhere as a supplier: no cost, no profit figure, no \u201cpays\u201d count and no Finalise link comes from it until the photo check or a person confirms the product is the same. The day\u2019s line counts these rows apart (\u201cwould pay if the picture match is confirmed\u201d).',
          '<b>How many products</b>: the tile shows every product that sells 5+ and is not ours; \u201cAll selling products\u201d shows the best 1,000 of them.',
          '<b>How far the finished list goes</b> (30 December): finishing began on 28 December 2026, so no earlier day exists. Under the last day stand the products next in line (a proven supplier and a profit, market data still to come), 60 at first and 100 more on a click. The last line says that the list ends and leads to the drop-ship winners and to all selling products.',
          'eBay allows 5,000 Browse calls a day. Its day runs from <b>08:00 to 08:00 UK</b> in winter, and since 28 December the portal counts that same day (it used to start again at midnight). <b>The team comes first</b>: 2,000 calls are kept for people until 12:00, and that part then shrinks evenly to 100 at 02:00 UK, because the hunters\u2019 own requests run from 10:00 to 02:00 with the most at 19:00. The hourly jobs share what is left evenly over the hours left. People may go on to <b>4,400</b>; the night\u2019s competitor finder has 240 above that; the rest is never touched. Twice an hour eBay itself is asked what is left, and its figure stands above our count.',
          '<b>Who used the calls</b>: Research status, first line, \u24d8 Who used them: every page and every job with its calls since eBay\u2019s day began, and the day before beside it (since 28 December).',
          '<b>No double reading</b>: a listing with options that we hold is asked for once, not twice; Auto-fill does not read a seller again whose sold count was read in the last two days (price, postage and title come from the search made now); a keyword\u2019s number of listings is kept three days. The prime listing itself is always read fresh.',
          '<b>Terapeak has its own daily limit</b> at eBay, about 2,000 requests a sign-in, counted from 08:00 UK. On 29 December the night reading used it up and every hunter was without Terapeak from 00:51. Since 30 December a read asks for all its parts together, the background stops at <b>1,500</b> requests so the hunters always have the rest, a closed Terapeak is named as the daily limit with the time it opens, and the owner gets one WhatsApp message on his own number.',
          '<b>Why eBay kept signing the Terapeak Chrome out (1 January)</b>: one sign-in lasted a whole week at 20 to 220 reads a day. Then the portal\u2019s own background reading grew to 700 to 1,000 a day, and every sign-in since ended within hours. So since 1 January the portal\u2019s own reads stop at <b>6 an hour and 100 a day</b>, everybody together at <b>30 an hour</b>, a person\u2019s read always goes first, and a reading of the last 7 days serves again instead of a new one. Fewer products a day can therefore be finished with new Terapeak figures; the waiting ones stand in line.',
          'More than this needs eBay\u2019s Application Growth Check \u2014 the owner\u2019s decision \u2014 never a second application.',
          'Since 28 December the picture search runs through the AliExpress connection at 6 listings a minute (about 360 an hour; 4 a minute until that evening); the office Chrome\u2019s one every 10 minutes was the limit before. Most eBay photos are edited, so most finds are look-alikes, and how fast those become proofs is set by the photo check (three runs an hour, 40 listings a run since 30 December; it runs on the Claude plan signed in on the office PC).',
          'Selling speed is the change between two readings of eBay\u2019s sold count, <b>not a nightly figure</b>; before the second reading it is counted (a listing younger than the window) or an average since listing.' ] }
      ] },

    { key: 'localHunt', label: 'Local Hunting', checked: '31 Dec 2026',
      what: 'Products held in the UK by UK wholesale suppliers. Each one is proven on eBay UK as the same product, costed by the company calculator and scored against the owner\u2019s rules. One click sends a good one into the normal hunt route. A product that sells but does not pay is searched for at a cheaper supplier. AliExpress is not involved.',
      who: 'Management and Ops Head \u00b7 only Management edits a supplier\u2019s facts', source: 'The collector on the office PC (supplier catalogues, eBay UK matching, stock readings) and the Engine (profit, score, stock zones, alerts)',
      flow: [
        { k: 'auto', t: 'Every hour the collector runs on the office PC', d: 'A hidden Windows task. It keeps the list of UK suppliers: the 107 of the supplier report and the ones found since. It reads each supplier\u2019s catalogue once a week, from the shop\u2019s own public product feed or from the price and stock file the supplier gave. The supplier\u2019s robots.txt is read first and obeyed. Logins and files never leave the PC.' },
        { k: 'auto', t: 'Each product inside the cost blocks is looked up on eBay UK', d: 'One search by title (UK, new, fixed price). The best same-title sellers are read in full, the pack size is compared and the photos are compared. At most 4,700 eBay calls in one eBay day (it turns at 08:00 UK; eBay allows this application 5,000). Half of each run goes to suppliers not tried yet, the other half to those whose products pay and sell. Every supplier gets a small trial first; after that the calls go to the suppliers and the cost bands that pay most often (30 Dec 2026; before, one supplier was worked to its end). A product with at least one same-title seller is filed, also one that does not pay or makes a loss (down to a rough loss of \u00a310 an order), so that a cheaper supplier can be looked for.' },
        { k: 'auto', t: 'The Engine works the profit, the score and the stock zone', d: 'The company calculator at their delivered price + \u00a32 and + \u00a33, by CPC and by General. The better route counts and the profit is judged at + \u00a33. Then the score out of 100. Each row is judged afresh when it is read, and every product again inside a day.' },
        { k: 'check', t: 'Is it kept out, and does it score 70 or more?', d: 'Decided by the Engine from the filed facts and the supplier\u2019s passport.',
          outs: [ { a: 'Kept out', b: 'never in a product list; counted under \u201cHow it works\u201d' }, { a: 'Score 70 or more', b: 'in the main list, best score first, 60 a page' }, { a: 'Score 50 to 69', b: 'one click away, under its own box' } ] },
        { k: 'auto', t: 'A product that sells but does not pay goes to \u201cCheaper supplier wanted\u201d', d: 'It has 5 or more sold on eBay and does not leave \u00a33 at this supplier\u2019s cost. The office PC searches every other supplier\u2019s catalogue it holds, and the web for up to 6 products a day, best sellers first. What it finds is filed as that supplier\u2019s own product. It shows on the row as \u201cAlso at\u201d, with a \u201cCheaper at\u201d badge when it costs less.' },
        { k: 'person', t: 'You open a row and read its proof', d: 'It opens under its own row, in the order of the Hunting page (30 December), with the UK supplier in the place of AliExpress: the supplier\u2019s photo beside the eBay photo, the sum by the company calculator, the supplier\u2019s own delivery and return terms, what each price leaves, the demand (15 days, 30 days, a day, in all), the seller, then the full market data: Terapeak, the listing\u2019s own sales history, the life cycle, the competition and the ways to sell. Last the other sellers and the same product at other suppliers. What is kept shows at once: the eBay research 3 days, Terapeak and the sales history 45 days. A reading older than a week is read again, and the page looks for it every 6 seconds for up to 5 minutes; while Terapeak is closed it says when it opens.' },
        { k: 'auto', t: 'The market of a product that pays is read ahead', d: 'Every fifth minute, day and night, one Local Hunting product that pays (shortlisted first, then by score) gets its eBay research and its Terapeak read before anyone opens it. One at a time, inside the background\u2019s share of Terapeak\u2019s day, and none once 70% of the day\u2019s eBay calls are used. A listing read in the last 30 days is left; one that eBay would not give is tried again after a day. A product opened while Terapeak is closed keeps its place and is read when it opens again.' },
        { k: 'person', t: 'You decide: Approve \u2192 hunt, Shortlist or Skip', d: 'Approve asks once, on the page: \u201cSend to Hunt approvals?\u201d. Yes sends a filled-in hunt and marks the product as sent. If the hunt is refused, the page shows the server\u2019s words and changes nothing. Shortlist and Skip can be undone. In the sent list, \u201cThe hunt was rejected\u201d takes a product back to the skipped ones.' },
        { k: 'auto', t: 'From there it is an ordinary hunt', d: 'It waits in Hunt approvals. After the approval there it goes to Send to listers like any other hunt.' },
        { k: 'auto', t: 'The stock guard watches it', d: 'Every product that is shortlisted, sent to Hunt approvals or listed is read again by its zone: green weekly, amber daily, red every 4 hours of the working day, critical at every run. A stock alert is one letter per product per zone per day: red and critical on the same day are two.' }
      ],
      bullets: [
        { h: 'The owner\u2019s rules', items: [
          '<b>Cost blocks</b> in steps of \u00a315. The cost is what we pay: the unit price with VAT plus one parcel. A supplier that sends free from an order value (\u201cfree over \u00a330\u201d), or charges more above one, is costed that way: one product is one order, so its own price decides. Block 1: \u00a30.01 to \u00a315.99 \u00b7 Block 2: \u00a316 to \u00a330 \u00b7 Block 3: \u00a330.01 to \u00a345 \u00b7 Block 4: \u00a345.01 to \u00a360 \u00b7 Block 5: \u00a360.01 to \u00a375 \u00b7 Block 6: \u00a375.01 to \u00a390 \u00b7 Block 7: \u00a390.01 to \u00a3105.',
          '<b>Profit</b> by the Criteria of the Hunting page: \u00a33 is the bar, \u00a32 to \u00a33 is an idea. The better of CPC and General counts.',
          '<b>Our price</b> is their delivered price + \u00a32 to + \u00a33. The profit is judged at + \u00a33.',
          '<b>Their price</b> is the delivered price of the best-selling seller of the same product. Where no seller has 5 sales, it is the middle delivered price of the sellers found. Only sellers of the same pack size count.',
          '<b>Delivery</b>: ideal within 3 working days. Up to 7 is accepted. Over 7 is not shown.',
          '<b>Returns</b>: 15 days is ideal. A supplier that takes back damaged or faulty goods only is accepted.',
          '<b>What is shown</b>: a product that fulfils 70% or more of the rules (score 70 or more). Scores 50 to 69 stay one click away.',
          '<b>Violation risk</b> is kept out. The Engine\u2019s policy study and brand words decide.',
          '<b>Never</b> a product we already list, and nothing that is not held in the UK.',
          '<b>Stock</b>: every product is studied weekly, a watched product by its zone. A red or critical one raises an alert with a suggestion box.',
          '<b>Demand proof</b>: the Product Hunt page\u2019s decision brief is shown for every product, under that page\u2019s own rules, with the decision graphs under it (28 Dec 2026; information only).',
          '<b>Suppliers</b>: UK-wide, big and small, unit shops and website-only, found continuously.',
          '<b>Accounts</b>: free trade accounts are opened by the agent. The owner types the password. The record of every account lives on this page, never a password.' ] },
        { h: 'The score, out of 100', items: [
          '<b>Profit, 30</b>: bar reached 30 \u00b7 idea 20 \u00b7 \u00a31 or more 8 \u00b7 less 0. A cost that rests on an assumed parcel price or VAT basis stops at 20.',
          '<b>Sales proof, 25</b> (the best-selling seller of the same product): 5 or more sold and 15 or more a month 25 \u00b7 5 or more sold and 5 or more a month 20 \u00b7 5 or more sold, slower 12 \u00b7 1 to 4 sold 8 \u00b7 none 0.',
          '<b>Delivery, 15</b> (the supplier\u2019s promise, longest day): 3 days or less 15 \u00b7 4 days 13 \u00b7 5 to 7 days 10 \u00b7 not known 5.',
          '<b>Returns, 10</b>: 15 days or more 10 \u00b7 fewer days, or damaged or faulty only 7 \u00b7 not known 4 \u00b7 none 0.',
          '<b>eBay permission, 10</b>: in writing 10 \u00b7 the website says yes 7 \u00b7 not stated 3.',
          '<b>Same product, 5</b>: barcode, same photo or a person\u2019s look 5 \u00b7 the photo check\u2019s look 4 \u00b7 still to check 0.',
          '<b>Stock, 5</b>: 50 or more 5 \u00b7 20 to 49 3 \u00b7 10 to 19 2 \u00b7 under 10 0 \u00b7 in stock with the count unknown 3.',
          '70 and above is shown.',
          '<b>Judged again</b> continuously: a twentieth of the products each hour (400 at least, 2,000 at most), so each inside a day, and all from the start when a rule or a policy notice changes. A supplier\u2019s products are judged again at once when its facts change.' ] },
        { h: 'Hard stops', items: [
          '<b>Kept out of every product list</b>: policy risk \u00b7 a product we already list or hunted \u00b7 a supplier that refuses eBay or does not send single orders \u00b7 delivery over 7 days \u00b7 a cost above \u00a3105 \u00b7 out of stock \u00b7 no same product on eBay.',
          'A photo a person marked <b>Not the same</b> leaves every list.',
          '<b>A brand or a character named</b>: the score stops at 60, so it is not in the main list. It is listed under its own click box and Approve is closed.',
          '<b>A care word</b> from the Engine\u2019s policy study: the same stop at 60. Approve stays open and the advice is shown beside the buttons.',
          '<b>Approve is closed</b> while the photo is still to check \u00b7 while the cost rests on an assumed parcel price or VAT basis \u00b7 while the supplier is not confirmed to send single orders \u00b7 while the product leaves under the idea bar \u00b7 when a brand is named. The row says which.' ] },
        { h: 'Cheaper supplier wanted', items: [
          '<b>What is in it</b>: products with 5 or more sold on eBay that do not leave \u00a33 at this supplier\u2019s cost. Best sellers first.',
          '<b>The search</b>: the office PC searches every other supplier\u2019s catalogue it holds (same barcode, or same title with the photo check), reads first the suppliers that sell that kind of product, and searches the web for up to 6 products a day, best sellers first (15 until 30 December: 69 searches in five days found nothing, so most of them now look for new suppliers).',
          '<b>Searched again</b> after 7 days. A watched product whose supplier is running out is searched again every day and goes first.',
          '<b>What is found</b> is filed as that supplier\u2019s own product and judged by the same rules. Nobody is contacted by the search.',
          '<b>The most a supplier may cost</b> is worked by the company calculator at their price + \u00a33.',
          '<b>On the row</b>: the most a supplier may cost for the product to pay, beside this supplier\u2019s cost. Then where the search stands: queued, or the day it was searched, how many catalogues, whether the web was searched, and what was found.',
          '<b>In every list</b>: \u201cAlso at\u201d names the other suppliers of the same product with their cost. A \u201cCheaper at\u201d badge shows when one costs less. The open row lists them all with cost, profit and stock.' ] },
        { h: 'Stock guard zones', items: [
          '<b>Watched</b>: every product that is shortlisted, sent to Hunt approvals or listed.',
          '<b>Fall</b> = units lost a day over the last 7 days of readings; a restock starts the count again. <b>Cover</b> = stock \u00f7 fall, in days, when a count is known.',
          '<b>Critical</b>: out of stock, or under 10 units, or under 3 days of cover.',
          '<b>Red</b>: under 20 units, or under 7 days of cover, or 60% gone in 7 days.',
          '<b>Amber</b>: under 50 units, or under 14 days of cover, or 40% gone in 7 days.',
          '<b>Green</b>: everything else. In stock with no count is green.',
          '<b>Stock figures</b>: a filed stock of 0 is out of stock. \u201cIn stock, no count\u201d is shown as such.',
          '<b>Read again</b>: green weekly \u00b7 amber daily \u00b7 red every 4 hours of the working day \u00b7 critical at every run.',
          '<b>The alert</b>: one letter per product per zone per day. Red and critical on the same day are two.',
          '<b>The suggestion box</b>: stop the listing now (critical) \u00b7 cap the eBay quantity at half the stock and switch to the backup supplier if one holds the same product (red) \u00b7 watch daily and ask for the restock date (amber).',
          '<b>The backup</b> is another supplier\u2019s row with the same barcode or the same eBay prime listing.' ] },
        { h: 'The approve route', items: [
          '<b>One click, then one Yes.</b> Approve \u2192 hunt asks \u201cSend to Hunt approvals?\u201d on the page itself. No is always there.',
          '<b>The hunt is filled in for you</b>: every box that eBay and Terapeak can fill.',
          '<b>Added from this page</b>: Product Link 1 = the supplier\u2019s product page \u00b7 Product Links 2 and 3 = backup suppliers when there are any \u00b7 Source Price = the cost delivered \u00b7 our selling price = their price + \u00a33 \u00b7 the supplier\u2019s delivery, returns and stock in the Comment \u00b7 a note that names it a Local Hunting product.',
          '<b>If the brief could not be read</b>, the hunt still goes: the title is the eBay listing\u2019s and the keyword is the first words of that title. The page says first that the Terapeak boxes will be empty.',
          '<b>Sent</b>: the product is marked as sent with the hunt\u2019s number and shows \u201cIn Hunt approvals\u201d. From there it is an ordinary hunt: Hunt approvals, then Send to listers.',
          '<b>Refused</b>: the page shows the server\u2019s words and changes nothing.',
          '<b>If the product cannot be marked as sent</b>, the row shows the Engine\u2019s words and the page does not ask again. A failed connection is tried again by itself.',
          '<b>The hunt was rejected</b>, on a sent product, takes it back to the skipped ones.' ] },
        { h: 'Suppliers and their facts', items: [
          '<b>The steps, in order</b>: Found \u00b7 Written to \u00b7 Replied \u00b7 Yes in writing \u00b7 Account open \u00b7 Prices connected \u00b7 Test parcels passed \u00b7 Live on products \u00b7 Left out.',
          '<b>The passport</b> of a supplier: eBay permission, single orders, delivery days, the price of one parcel, the VAT basis, returns, where its prices come from, its trade account and the next step.',
          '<b>Labels</b> show the supplier\u2019s own delivery time and return policy, as its site states them where we have read them. No label compares with a rule.',
          '<b>Edit the facts</b> is for Management only. What a person sets wins over what was found, field by field, and carries a small dot. An empty box clears it. Saving scores that supplier\u2019s products again at once.',
          '<b>As their site states it</b>: the office PC files what it read on the supplier\u2019s site about delivery and returns; Management can type over it, 200 characters each. The price of one parcel is entered as we pay it, with VAT, and then stands for every product of that supplier.',
          '<b>Passwords are never kept here.</b> The account record holds whether an account is open, the login e-mail used and the date.' ] },
        { h: 'The collector and its alerts', items: [
          'One hidden Windows task on the office PC, every hour. Catalogues are read weekly for each supplier, spread over the week.',
          'A supplier whose website blocks the reader is left alone until the next day. Nothing works around a block or a login.',
          'eBay matching stops at 4,700 calls in one eBay day and carries on when that day turns, at 08:00 UK. At the start of each run the PC asks eBay how many calls are used, and the higher of the two counts is taken.',
          '<b>Progress, day by day</b> (30 Dec 2026), at the top of the page: catalogues read, products checked on eBay, how many sell there, new products filed, how many of them pay and are shown now, photo looks, new suppliers, delivery pages read and searches for a cheaper source. Today and yesterday stand open; \u201cThe days before\u201d opens the rest. The line above the table adds up every day since the first one shown. A product that pays is \u201cnot shown yet\u201d while its score is under 70: nobody has sold it on eBay yet, its photo is still to check, or a fact of the supplier is missing. The status line says when the PC last ran, how many products it checked and when it runs next.',
          '<b>New suppliers</b> are searched for up to 12 times a day, one kind of goods at a time. A site is kept only when it answers and its home page shows a UK trade seller. Its eBay permission and single orders stay \u201cnot known\u201d until its own site or a person says so.',
          '<b>A supplier\u2019s delivery, returns and VAT pages</b> are read by the PC when it has products that pay and one of these facts is missing: up to 3 suppliers a run, 24 a day. A fact is kept only with the sentence it stands in, and never over a fact already on file.',
          'The Suppliers tab shows 40 suppliers at a time; \u201cShow 40 more\u201d opens the next ones, and the search box looks through all of them. <b>Where it stands</b>, on that tab: catalogue read \u00b7 to be read next \u00b7 prices behind a login \u00b7 no price list to read \u00b7 site refuses a reader \u00b7 not suitable \u00b7 not reachable. \u201cAccount page found\u201d lists the suppliers whose sign-up page is known; nothing is filled in by the PC. The suppliers with the most products waiting on them stand first. A supplier\u2019s own words, the parcel details and our notes are closed behind a small box; \u201cRead before writing\u201d marks a supplier with a warning.',
          'When the collector stops filing a product, only a product nobody touched leaves the lists. A skip, a \u201cnot the same\u201d and a watched product stay as they are.',
          'When the collector has been silent for 26 hours the Engine rings once a day, and the page shows one small line that opens on a click.' ] },
        { h: 'Not built yet', items: [
          '<b>Sending supplier e-mails</b>: built after the owner names the sending address and approves the text and the first list. Until then nobody is written to.',
          '<b>Our own sales pace in the stock guard</b>: joins when the first Local Hunting product is listed.',
          '<b>Ending or changing an eBay listing from the stock guard</b>: the box suggests, a person acts.' ] }
      ] },

    { key: 'hunting', label: 'Product Hunt Page', checked: '1 Jan 2027',
      detail: [
        { h: 'The 33 columns exist because', items: [
          'Every refusal reason the reviewers use maps to one of them \u2014 a blank column is usually the reason a hunt comes back.',
          'The <b>Our Profit</b> and ROI saved with the hunt, which the reviewer sees, are still worked at Submit by the sheet\u2019s older sum (calculation price, source price, shipping to us; nothing taken off for advertising). Block 8 on the page is the hunters\u2019 calculator by every way to sell: the two are different sums.',
          'Supplier links are part of the hunt, not an afterthought \u2014 <b>all three product links are required</b> on a New or Seasonal hunt, but the portal does not refuse a dead one: the reviewer must open it.',
          'Auto-filled figures must be checked against the blue source chip before they are trusted.'] },
        { h: 'What is on the page', rows: [
          ['Closed boxes', 'Opened by a click: <b>Check AliExpress links for duplicates</b> \u00b7 <b>Department</b> (New \u00b7 Duplicated \u00b7 Seasonal; the box names the one chosen, New item unless changed) \u00b7 <b>My hunts</b> \u00b7 <b>Violations study</b>.'],
          ['Auto-fill', 'Paste the eBay and AliExpress links: the numbers, the keywords and the description fill in, a blue chip under every filled box says where the figure came from, and the <b>decision brief</b> opens under it. Clear empties everything in one press.'],
          ['The suppliers, straight from AliExpress (28 December)', 'The main supplier is read from AliExpress through the company\u2019s own approved connection, and <b>links 2 and 3 are found by picture</b>: AliExpress\u2019s picture search looks for the main supplier\u2019s photo and for the eBay photo. No browser and no robot check is involved. <b>Suppliers by picture</b>, under the progress list, shows every find with its photo, price, UK delivery, rating, sales, stock and the time it was read. With only the eBay link pasted it shows who carries that photo, and one press makes one of them the main supplier.'],
          ['When AliExpress does not answer (28 December)', 'A hunter\u2019s Auto-fill now goes ahead of every job that reads AliExpress by itself, and each of its reads is asked up to eight times. Before, a read refused three times sent the whole job to the office Chrome without a word: the form showed \u201crunning\u201d for 100 seconds and links 2 and 3 stayed empty. If AliExpress still does not answer for the main link, the progress line says so in plain words, the office reader takes that one page, and the picture search by the eBay photo still runs, so links 2 and 3 arrive whatever happened to link 1.'],
          ['Fewer than two suppliers with the same photo (28 December)', 'The <b>look-alikes</b> then stand open under Suppliers by picture, and the nearest three are read to the end: price, UK delivery charge and days, rating, sales, stock, and in orange why one would not do. Compare the photo and press <b>Link 2</b> or <b>Link 3</b>. A look-alike is never filled in by itself: only the same photo is proof.'],
          ['What fills links 2 and 3 by itself', 'Only a supplier with the <b>very same photo</b>: the portal lays the two pictures over each other in 576 areas, and they must agree in 0.99 of 1 with at most 3% of the areas different. The main supplier\u2019s cover photo has to be among that supplier\u2019s photos, or the other way round, or its cover is the eBay photo. It also has to be one that is on sale, in stock, delivers to the UK, is not rated under 4.3, and costs between half and double the main supplier: the same photo at a far price is usually another pack size. Order: rated 4.3+ with 300+ sold first, then those with sales, then the cheapest delivered. A find that misses one of these is still listed, with the reason on it. A <b>look-alike</b> stands in a closed box and is never filled in by itself.'],
          ['When the main link is wrong', 'A main link whose title has nothing in common with the hunted product is <b>compared by photo</b> before anything is refused (28 December, owner: box 8 stood empty with no reason given). If one of its first six photos is the eBay photo, its price and picture are taken and the Comment says \u201cits title differs from the eBay title, its photo is the same\u201d. Only a link that differs in <b>both</b> gives no price and no picture, and its photo is not searched: links 2 and 3 then come from the eBay photo only.'],
          ['\u201cSame product\u201d: one press (28 December)', 'When Product Link 1 was read as a different product, its card under Suppliers and <b>box 8 \u00b7 Ways to sell</b> both say so, name the title that was read, and carry one box: <b>Same product \u00b7 use \u00a3x.xx</b>. A press puts that price in Source Price (and its picture in Image Link if empty) and every sum is worked at once; the card then reads \u201cits price was taken on your word that it is the same product\u201d. Or put the right link in Product Link 1, or type the Source Price. Box 8 never stands empty without its reason.'],
          ['Free delivery or Choice only (28 December)', 'Owner: \u201ctarget only the suppliers that give free delivery in Choice, or free delivery outside it\u201d. Each supplier card shows its delivery as AliExpress states it: \u201cChoice: \u00a31.99 delivery, free over \u00a38\u201d, \u201cfree delivery\u201d, or the charge. A supplier that charges delivery and is not Choice is <b>never filled in as link 2 or 3</b> (its card says \u201ccharges \u00a3x delivery and is not Choice\u201d). When the hunter\u2019s own Product Link 1 is such a supplier its price is still taken, and the note says to pick another link. The delivery charge is not added to the cost.'],
          ['When AliExpress does not answer', 'The supplier side goes to the reader in the office Chrome, as before 28 December; links 2 and 3 are then added by hand. A question AliExpress did not answer reads \u201cUK delivery could not be read\u201d, never \u201cno delivery\u201d. A supplier\u2019s reading serves every page for 30 minutes. AliExpress\u2019s connection counts fewer units sold than its page does (4,000+ against 10,000+ on one product), so the sold figure here is the lower one. The Source Price is the product\u2019s own price; its delivery charge stands beside it.'],
          ['When only one of the two links is new (27 December)', 'The research starts by itself the moment both links are in. If one link is new and the other is still the last item\u2019s, the page <b>waits</b> and says which link it is waiting for: replace that one too and the run starts by itself, or press <b>Auto-fill</b> to use the pair as it stands (another supplier for the same listing, say). A new eBay link still starts its own eBay research and Terapeak at once. An old pair is often in the boxes, because the form remembers an unfinished hunt. Why (owner, 27 December): a timed run took 65 seconds instead of 25. A new eBay link beside the old AliExpress link had started a whole run on that wrong pair, and the right run waited behind it on the one supplier reader. An exact research phrase on the same pair, and a product finalised on the Hunting dashboard, start by themselves as before.'],
          ['The decision brief', 'Opens by itself once the links are in (owner, 26 December). Top to bottom: <b>the two answers</b>, <b>the market</b> (Terapeak\u2019s charts with their findings), <b>Demand Insights</b> (the prime listing\u2019s own sales, counted from eBay\u2019s purchase history), <b>life cycle, competition and room</b>, and what a listing could sell over the next 14 weeks. A part still being read says so and lands by itself: the page asks again every 2 seconds in the first 45 seconds, then every 6 seconds, for 5 minutes.'],
          ['A product finalised on the Hunting dashboard', 'Arrives filled in, with both links already in Auto-fill, and the research starts by itself. A band at the top says what is happening. The hunt is <b>submitted by itself once every required box is full</b> \u2014 the same required boxes and the same checks as a press on Submit. If the research ends and a box is still empty (often Product Link 2 and 3, when fewer than three identical suppliers are known), it stops and lists the boxes. Typing in the form, or \u201cStop \u2014 I will submit myself\u201d, hands it back to the hunter.'],
          ['8 \u00b7 Ways to sell', 'Inside the form, above the Comment box; it replaced the old Projected profit card (26 December). The profit of <b>CPC</b>, <b>General</b>, <b>Sale event + CPC</b> and <b>Sale event + General</b> at three prices: their price, their price + \u00a32 and their price + \u00a33, plus the hunter\u2019s own proposed price when it is none of the three. Click boxes set the sale event at 5, 10, 15 or 20% off. One line names the way most likely to work for us, and a last column gives the lowest price at which each way pays. Every figure is the hunters\u2019 calculator\u2019s own sum, to the penny.'],
          ['9 \u00b7 Comment box', 'The last box before Submit (owner, 26 December; it was \u201cYour suggestions\u201d from the 25th), optional: comments, ideas, anything the hunter wants to mention. It goes with the hunt in the sheet\u2019s Comment column, and Management reads it first on the approval card. What the portal itself adds to a finalised product is kept apart from the hunter\u2019s words.'],
          ['Note for the lister (1 January 2027)', 'The second box of block 9, optional. Management reads it on the approval card, and after the approval the lister reads it on the listing job, in the archive and in the Listing studio. Only this note reaches the lister, never the rest of the comments.'],
          ['Product Link 2 and 3 a hunter chose (1 January 2027)', 'Chosen on the Hunting page, they arrive filled in and the research does not replace them.'],
          ['The violation warning', 'Title, keyword and description are judged against every notice eBay has sent us. A warning stops the first Submit and says what was found, why eBay stops it and how to stay safe; a second Submit goes through, for a product that is genuinely safe.'],
          ['My hunts', 'Shown only to someone who has hunted; the closed box counts what was sent back to fix. This is where a hunter reads the decision and presses Revise. Test rows are not shown.'],
          ['The gate', 'A person. The <b>\u00a34 profit principle</b> is a refusal reason the reviewer can choose; the system blocks nothing on profit.'],
          ['The backup', 'Every hunt reaches the backup workbook within about five minutes of being submitted.'],
          ['One page since 25 December', 'The old Product hunting page is deleted and Product hunting 2 took its place and its address; the old #hunting2 address leads here.'] ] },
        { h: 'The decision brief, part by part', rows: [
          ['The two answers', '<b>Will it be a basis for growth for us over the next 2 to 3 months?</b> and <b>Is there room to sell above the market price and stay profitable?</b> Each is YES, WITH CARE, NO or WAITING, with the figures behind it. They stand apart because a product can pay today and still be nothing to build on.'],
          ['The market', 'Terapeak for the main keyword on eBay UK. Click boxes: 30 days, 60 days, 90 days, 12 months, 2 years. Each shows units sold and the average sold price on one time line (hover, or the arrow keys, reads any day or week; \u201cThe figures as a table\u201d lists them), the findings of that period in words, and one concluding principle. The 12-month and 2-year charts also carry the same week a year earlier and the estimate for the next 14 weeks (a rough one with a range when the product has no last year).'],
          ['Demand Insights \u00b7 the prime listing\u2019s own sales', 'The same data the Demand Insights extension shows on eBay\u2019s Item Purchase History page, counted by the portal itself from that page\u2019s own purchase rows and laid out in the same order (owner, 26 December: brought the way Terapeak\u2019s charts are, with no second page to open). <b>The direction</b>: rising, steady or falling demand. <b>Headline figures</b>: sold in 30 days, average daily sales, time since the last sale, price swing. <b>Exact sales</b>: the last 24 hours, 3, 7, 14, 30 and 90 days. <b>Performance</b>: sales a week and a month, units on the list, sold by offer, average price paid, price range, Terapeak\u2019s own 30-day count. <b>Trends</b>: a bar for every UK day with its 7-day average, the price paid each day, and the best-selling options. It lands in the same read as Terapeak.'],
          ['How the direction is read', 'The newer half of the days the purchase list covers against the older half, 45 days each at most: 15% or more up is <b>rising</b>, 15% or more down is <b>falling</b>, in between is <b>steady</b>; under 6 sales is too few to tell. The extension\u2019s score out of 100 is its own sum and is not copied.'],
          ['Life cycle, competition and room', 'The product life-cycle curve (introduction, growth, maturity, decline) with the keyword marked on it; a map of demand against crowding; the price ladder of the keyword\u2019s 50 best sellers with their price and our + \u00a32 line marked; and what an average seller, the 50th, the 10th and the prime listing could sell over the next 14 weeks.'],
          ['The decision graphs (28 December)', '<b>Since 30 December they are drawn for the owner alone; the hunting staff see the page without them.</b> Under the brief stand the <b>decision graphs</b> (28 Dec 2026), 14 pictures side by side in one run, each with its finding in one sentence and a small tag for its stage; the drawn ones come first, the ones with no data last. <b>Hunting</b>: open water (sold against listings), crowding (the gap between the two lowest delivered prices), life cycle (this 30 days against the 30 before), the supplier\u2019s rating. <b>Sell or skip</b>: money steps, the strongest lever, the profit hill by price, the risk picture (20,000 tries), delivery speed. <b>After launch</b>: needed ROAS, bad luck or bad product, the next pound of adverts, signal or noise, reputation. They are worked on the company calculator with the \u00a33 and \u00a32 bars, from the listing\u2019s own price, cost, orders and adverts. A product that holds \u00a32 but not \u00a33 when things go a bit wrong is named an idea. <b>Information only</b>: no graph blocks, prices, pauses or lists anything. A graph with a missing input says NO DATA and names what is missing. The three advert graphs are shown to Management.'],
          ['What the graphs say (30 December)', 'One box under the Terapeak graphs: on one side the period on screen, on the other what all five periods say together, and under them one line, <b>What to do</b>. Short words only; every figure in full opens under it.'],
          ['Where it is read', 'In the Terapeak Chrome, by its resident reader, read-only: nothing on eBay is clicked, typed or changed. Terapeak and the purchase tables arrive together, in one read. Terapeak\u2019s figures and the listing\u2019s history are kept 6 hours, Terapeak\u2019s graphs 30 days. A read is shown the moment it lands. Terapeak now and then answers one part of a read empty: the reader asks that part again, twice at most. If a read still arrived without its 30-day totals, its price list or its day-by-day or week-by-week figures, the page says which part is missing and the next Auto-fill on that listing asks again by itself. The photograph of eBay\u2019s page with the extension\u2019s panel is switched off (26 December): it kept the reader busy 15 to 20 seconds on every listing, and the page counts the same figures itself.'],
          ['How fast (26 December)', 'The aim is everything on the page inside 25 to 30 seconds of the press. <b>Measured on the live page that evening</b>, on a listing never read before: eBay boxes at 5 seconds, Terapeak with Demand Insights and the two answers at 20, the supplier\u2019s price and image at 20, the listing title and description at 29. The Terapeak reader and the supplier reader are handed their jobs the moment the eBay research knows the keyword (about 3 seconds after the press), the engine writes a finished read into its job first and tidies up after answering, the page looks for a missing part every 2 seconds in the first 45 seconds, and a read that has just landed is never queued a second time.'],
          ['What makes a run slower', 'Two other runs the same evening took 1:11 and 1:28. The causes, in the order they cost: <b>the reader was between two polls</b> (a reader is a Claude session on the office PC; between two polls it needs a turn of its own, and a job that arrives in that gap waits for it: up to 30 seconds; since 26 December a reader polls for 9 minutes at a time instead of 80 seconds, so the gap comes far less often); <b>a reader was restarting</b> (each reader restarts every 2 hours and is deaf for about 45 seconds); <b>the office PC is short of memory</b> (8 GB, and more than twice that in use), which makes every step of a reader wait on the disk; an AliExpress robot check on the supplier page (a person slides it); a tab that Chrome has put to sleep (two extra steps).'],
          ['When a reader has stopped (27 December)', 'On 26 December at 23:30 an Auto-fill said \u201crunning 7:03\u201d on Terapeak and on the supplier. Both readers had stopped before the press: the Terapeak Chrome had dropped off the Claude link at 22:55 (as it had for 7 hours on 23 December and 4 hours on 25 December), and an AliExpress robot check had waited in the office Chrome since 22:40. Nothing told anyone. <b>Now the page says it.</b> The engine keeps each reader\u2019s last sign of life (a reader asks its queue every 2 seconds) and the reader\u2019s own word when it cannot work. A reader silent for 150 seconds, or one that says its Chrome is not connected, is <b>stopped</b>: a red line at the top of the Auto-fill box names it before any press, with the UK time it began and what to do, and its stage in the progress list reads \u201cstopped\u201d with the same reason instead of \u201crunning\u201d. A robot check is named from the moment the reader first meets it. Everything the other reader and the eBay research can fill is still filled.'],
          ['When eBay signs the Terapeak Chrome out (1 January)', '<b>Hunters carry on.</b> The Auto-fill box says calmly that Terapeak is on hold, and the five boxes only Terapeak can fill (main page, second page, average sold price picture, Sell Through, Sold Unit Analysis) are not needed to submit; an empty one is saved as \u201cNot read yet (Terapeak on hold)\u201d. The same holds when a reading has not come 5 minutes after the press. A reading kept from before is shown with its date. <b>Once every listed Chrome is signed out, the reader leaves eBay alone</b>: it opens nothing there until a person has signed in, and looks by itself once an hour (every 3 hours when eBay asks for its security check). Before, it opened the closed page again and again, and eBay answered with a robot check. <b>Management sees what to do</b>: on that remote desktop open eBay Seller Hub, sign in with \u201cStay signed in\u201d ticked, then press <b>I have signed in</b> (here, or under the small line on the Hunting dashboard). The reader looks at once and the page says whether it reads again. The owner gets no WhatsApp message about a sign-out (his word, 2 January): the reader looks through every Chrome again each hour by itself, and this line is for Management.'],
          ['Which Chrome reads Terapeak (1 January)', 'Whichever of the listed Chromes has <b>eBay signed in as Hafiza</b> (the owner: “it stays signed in on one of these computers; check all of them and start from where it is on”). The list stands on the office PC: the Hafiza remote desktop, Hafiza’s Chrome profile on the office Mac, and the two Chromes of the office PC. The reader stays where it is until that Chrome is signed out or not connected, then goes to the next with the same job in hand; a place that failed is left alone for 50 minutes. <b>It reads only where eBay greets Hafiza</b>: a Chrome signed in to another seller is never used. It does not move on when eBay asks for its security check or says the day’s limit is reached. Nobody is asked to sign in until every place has been tried.'],
          ['Who is told', '<b>Management is alerted</b> (the portal bell and the alerts centre), once in 6 hours for each reader: at once, at any hour, when a hunter is waiting on the stopped reader; between 08:00 and 22:00 UK when the reader itself says it cannot work; and from the hourly pulse once a reader has been away an hour (the small line under the Hunting dashboard\u2019s tiles then names it too, for Management). A robot check rings when it has waited 10 minutes. The first sign of life from the reader ends the outage by itself: no button to press.'],
          ['A robot check and the hunter\u2019s own supplier page', 'A check that came from a background picture search no longer costs a hunt its supplier: the reader opens the supplier page in a new tab and reads it, because AliExpress usually still serves a product page while its search page asks for the slide. Only when that page is refused too does the hunt wait (\u201cwaiting \u00b7 robot check\u201d), and it runs again by itself after the slide. A reader that wrote the listing text from the eBay title because of a check has that hunt\u2019s main supplier marked \u201crobot check\u201d by the engine, never \u201cdone\u201d and never \u201crunning\u201d.'],
          ['After a reader comes back', 'The hunt pasted last is read first. A hunter\u2019s job older than 30 minutes is not read any more (a new press queues a new one), so nobody waits behind an evening\u2019s backlog. The page asks for the stages every 2 seconds in the first 45 seconds, every 4 seconds up to 3 minutes, then every 15 seconds.'],
          ['What only a person can do', 'Open Chrome on the remote desktop where eBay is signed in as Hafiza, with Seller Hub signed in, and leave it open (Terapeak then reconnects by itself within 5 minutes), and slide the AliExpress check in the office Chrome\u2019s tab called \u201cCAPTCHA Verification\u201d. The portal never solves a robot check and never signs in anywhere.'],
          ['Honest limits', 'eBay lists 90 days of purchases, and for a fast seller only its latest hundred or so: a window the list does not reach across carries a + (at least). Terapeak\u2019s 50 best sellers are the keyword\u2019s market, not only the identical product. The Demand Insights score out of 100 is the extension\u2019s own and is not shown; every figure on the page is worked from eBay\u2019s own tables.'] ] },
        { h: 'How the brief judges', rows: [
          ['Whose criteria', 'Built on 26 December 2026 at the owner\u2019s request. They are reading aids, not rules of the business; the owner can change any of them.'],
          ['Life-cycle stage', 'From Terapeak\u2019s 2-year weekly series, whole weeks only. <b>Introduction</b>: under 28 weeks of sales. <b>Growth</b>: the last 14 weeks are 20% or more above the same 14 weeks a year earlier and the year is not down; or the year is up 20% and the 14 weeks 10%. <b>Decline</b>: 35% or more below; or 20% below with the year down; or the year down 20% and the 14 weeks 10%. <b>Maturity</b>: everything between (\u201csoftening\u201d below \u22125%, \u201cstill growing a little\u201d above +5%). With under 66 weeks of sales: the last 14 weeks against the 14 before, 25% either way, and no season or year-on-year figure is given, because the keyword has no last year. Its first answer is then WITH CARE, or NO when it is falling; never YES.'],
          ['Season', 'The best 14 weeks in a row of the last 52: 43% or more of the year\u2019s sales = a seasonal product; 33% or more = all-year sales with a seasonal lift; an even year would give 27%. A seasonal product should be live 6 weeks before its selling weeks begin.'],
          ['The next 14 weeks', 'Last year\u2019s 14 weeks that followed, times this year\u2019s level against last year (kept between 0.5 and 2). Against the last 14 weeks: demand <b>holds</b> at 90% or more, <b>eases</b> at 60 to 90%, <b>falls</b> under 60%.'],
          ['A product with no last year (1 January 2027)', 'Under 66 weeks of sales there is nothing to copy, and until this day the graph stayed empty. It now carries on the pace of the last 4 weeks, with a shaded range of 0.6 to 2.5 times that pace, marked <b>rough estimate</b>. Tried on past sales, about half of such products ended inside the range; last year\u2019s method missed by about 10% in the middle case, this one by about two thirds. So it is shown to read, and <b>no answer uses it</b>. Under 14 weeks of sales, or with nothing sold in the last 4 weeks, nothing is drawn and the page says why.'],
          ['Crowding', 'Three signals from Terapeak\u2019s last 30 days, 0 to 2 points each: sales per seller a month (8 or more = 2, 3 or more = 1); sell-through (35% or more = 2, 15% or more = 1); the share of the 5 best listings (25% or less = 2, 50% or less = 1). 80% of the points or more = open, 50% = contested, 20% = crowded, under that = saturated.'],
          ['Room above the market', 'Of the units the keyword\u2019s 50 best sellers sold in 30 days, counted at what the buyer paid (sold price plus postage): 30% or more at their price + \u00a33 or above = room; 30% or more at + \u00a32 = some room; less = tight, the keyword buys on price.'],
          ['Answer 1 \u00b7 growth', 'NO: demand falls, or the keyword is in decline and its demand does not hold. YES: growth or maturity, demand holds, and the keyword is not saturated. Everything else: WITH CARE.'],
          ['Answer 2 \u00b7 above the market', 'NO: no way to sell reaches \u00a32 inside our band. YES: a way pays \u00a33 and the market buys at that price (room or some room). WITH CARE: it pays only on paper (tight room, or Terapeak not read yet), or it is only an idea (\u00a32 to \u00a33).'],
          ['The way most likely to work', 'Only CPC or General, and only inside the band (the price rule: never under the competitor; our price is theirs + \u00a32 to + \u00a33, postage counted). Where the market buys at + \u00a33 the top of the band is used, otherwise + \u00a32; at that price the way that leaves more is named. A sale event is named as an extra, listed at + \u00a33 so that the buyer still pays inside the band. The pick is made on profit an order; it does not know which way brings more buyers \u2014 that stays the judgement of the person approving.'],
          ['Chart findings', 'Sales \u201cup\u201d or \u201cdown\u201d means 10% or more; a price is \u201cholding\u201d inside 3%; year on year is \u201clevel\u201d inside 5%.'],
          ['What a listing could sell', 'The estimate for the keyword\u2019s next 14 weeks, shared out at today\u2019s 30-day shares. A proportion, not a promise.'] ] },
        { h: 'Before you submit', items: [
          'An AliExpress product already hunted is blocked; only Management can override it, with a note (written in the duplicate-check box).',
          'New and Seasonal hunts need every research box except the Temu link and the Comment box; only a Duplicated hunt may be sent with the five core boxes.',
          'If in doubt about a violation, leave the product: as drop shippers we cannot prove much to eBay.'] }
      ],
      what: 'The one hunt form: 33 columns, most of them filled by the research, with a decision brief on the product (the market, the competitor\u2019s own sales, life cycle, room above the market), the profit of every way to sell, the violation check and the hunter\u2019s Comment box before it is submitted.',
      who: 'Hunters', source: 'The hunt form, automatic filling, Terapeak and eBay\u2019s purchase history read in the Terapeak Chrome, the hunters\u2019 calculator and eBay\u2019s own notices',
      flow: [
        { k: 'auto', t: 'The boxes fill themselves where they can', d: 'From the two links pasted, or from a product finalised on the Hunting dashboard.' },
        { k: 'auto', t: 'Every filled box says where its figure came from', d: 'So a hunter knows what was found and what they must still establish.' },
        { k: 'auto', t: 'The decision brief is read and drawn', d: 'Terapeak\u2019s 30 days, 90 days and 2 years, the 50 best sellers\u2019 prices and the prime listing\u2019s purchase history are read in the Terapeak Chrome; the charts, their findings and the two answers land by themselves.' },
        { k: 'auto', t: 'Block 8 works the profit of every way to sell', d: 'CPC, General and a sale event, at their price, + \u00a32 and + \u00a33, from the hunters\u2019 calculator, as the prices are typed.' },
        { k: 'check', t: 'Is it like something eBay removed from us?', d: 'Judged on title, keyword and description against every notice.',
          outs: [ { a: 'No', b: 'it goes on' }, { a: 'Yes', b: 'stopped once, with the reason and how to stay safe' } ] },
        { k: 'person', t: 'You write in the Comment box and submit', d: 'A finalised product submits itself when every required box is full and no warning stands; nothing is ever sent half-filled.' },
        { k: 'check', t: 'Does the reviewer accept it?', d: 'The \u00a34 profit principle is one of the reasons to refuse; the system does not test it.',
          outs: [ { a: 'Yes', b: 'approved' }, { a: 'No', b: 'refused or sent back, with the reason' } ] }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Every hunt reaches the <b>backup workbook within about five minutes</b> of being submitted.',
          'A filled box is <b>labelled with its source</b>; a blank one is still the hunter\u2019s job.',
          'A finalised hunt is submitted automatically <b>only when every required box is full</b> and no warning stands.',
          'We <b>never sell under the competitor</b>: our price is theirs + \u00a32 to + \u00a33, and every profit on the page is judged there. \u00a33 an order pays; \u00a32 to \u00a33 with demand is an idea.',
          'Hunters see the <b>profit</b> of each way to sell; the fee and advertising lines are shown to Management and the Ops Head only.',
          'The <b>\u00a34 profit principle</b> is judged by the reviewer, not enforced by the system. A refusal always names its reason.' ] }
      ] },

    { key: 'approvedArchive', label: 'Send to listers', checked: '22 Dec 2026',
      detail: [
        { h: 'Choosing an account and a lister', items: [
          'The account decides whose books, whose fees and whose standards carry it \u2014 it is not a cosmetic choice.',
          'The campaign type decides what the advertising rules will do with it from day 1.',
          'A lister already at eleven gets nothing from the midnight top-up; it fills whoever is short.',
          'Items sitting long in <b>Pending send</b> are approved money doing nothing.'] },
        { h: 'The two sections', rows: [
          ['Pending send', 'Approved items with no listing task yet \u2014 each a card with one form: account \u00b7 campaign type \u00b7 lister.'],
          ['Sent', 'Items already handed over, with who holds them and the status.'],
          ['Approval itself', 'No longer picks a lister. Approving says the product is good, and nothing else.'],
          ['The owner\u2019s picks', 'Stay on the card, so a product keeps its chosen account and lister until it is sent.'],
          ['UK midnight', 'Every lister is topped up to <b>eleven</b> from this same pile.'],
          ['Profit on the card', 'Rides only for the roles the server lets see it.'] ] },
        { h: 'Before you decide', items: [
          'If the lister picked on a card is already at eleven, the card waits for the owner; it is not given to somebody else.'] }
      ],
      what: 'The second step after approval: choosing who lists an approved product, on which account, with which campaign.',
      who: 'Management and Ops Head pick and send \u00b7 Team Lead and Listing Manager look only', source: 'The approved pile',
      flow: [
        { k: 'auto', t: 'Approval no longer picks a lister', d: 'Approving says the product is good. Nothing else.' },
        { k: 'person', t: 'Here you choose the account, the campaign type and the lister', d: 'Each approved product is a card with that one form on it.' },
        { k: 'auto', t: 'Send creates the listing task', d: 'And the product moves from Pending send to Sent, showing who holds it and how it is going.' },
        { k: 'auto', t: 'At UK midnight every lister is topped up to eleven', d: 'From this same approved pile, so nobody runs dry overnight.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Two sections only: <b>Pending send</b> and <b>Sent</b>.',
          'The owner\u2019s picks stay on the card, so a product keeps its chosen account and lister until it is sent.',
          'Profit figures ride on the card only for the roles the server lets see them.' ] }
      ] },

    { key: 'huntRevisions', label: 'Revisions (hunting)', checked: '22 Dec 2026',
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
          'The page hands off and does not save \u2014 the revision itself is written by the hunt form, so there is one place where a hunt is saved.'] },
        { h: 'Before you decide', items: [
          'It also lists requests a lister raised while listing an approved product; those hunts stay approved and are not back in the approval queue.'] }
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

    { key: 'huntRecords', label: 'Hunt records', checked: '22 Dec 2026',
      detail: [
        { h: 'Using it well', items: [
          'Read the <b>not approved</b> tab before hunting \u2014 the reasons are the training.',
          'Check whether a product was refused before; re-submitting a refused product is the commonest waste in hunting.'] },
        { h: 'The three tabs', rows: [
          ['Approved', 'What cleared the gate.'],
          ['Not approved', 'With every rejection reason \u2014 which is the training.'],
          ['Pending approval', 'Still in the pipeline.'],
          ['Order', 'Newest first. Each tab loads its newest <b>400</b> hunts; older ones are kept but not shown, and the search box searches only what is loaded.'],
          ['Read-only', 'Reviewers still decide on Hunt approvals; this page decides nothing.'],
          ['Profit and personal fields', 'Stripped per role by the server.'] ] }
      ],
      what: 'The whole hunting history in three tabs by outcome: approved, not approved, still pending.',
      who: 'Every hunter, and the leads', source: 'The hunting database',
      flow: [
        { k: 'auto', t: 'The newest 400 hunts of each outcome, newest first', d: 'Older ones stay in the database but are not listed here, so an empty search does not prove a product was never hunted.' },
        { k: 'person', t: 'A hunter reads the rejections before hunting again', d: 'That is the point of the page: the reasons are the training.' },
        { k: 'stop', t: 'Read-only', d: 'Decisions are still made on Hunt approvals. This page decides nothing.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Three tabs: <b>Approved \u00b7 Not approved \u00b7 Pending approval</b>.',
          'Profit and personal fields are stripped per role by the server, not hidden by the page.' ] }
      ] },

    { key: 'ideaBox', label: 'Idea box', checked: '22 Dec 2026',
      detail: [
        { h: 'Why it is kept permanently', items: [
          'An idea refused today can be right in three months \u2014 the record is what makes that possible.',
          'The author is credited, which is the whole reason people keep sending them.'] },
        { h: 'How an idea travels', rows: [
          ['Who may send one', '<b>Every approved person</b> \u2014 not only hunters.'],
          ['The record', 'Permanent, and the author is credited.'],
          ['The states', 'NEW \u2192 PICKED UP \u2192 HUNTED, or NOT NOW.'],
          ['If it gets built', 'The person who sent it is notified every time its state changes, and a leaderboard counts ideas sent and hunted.'] ] },
        { h: 'Before you decide', items: [
          'Hunters, the Team Lead and Management see every idea; everybody else sees only their own.'] }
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
          'The record is <b>permanent</b> and the author is credited; the sender is told whenever its state changes.' ] }
      ] },

    { key: 'csSignals', label: 'CS signals', checked: '22 Dec 2026',
      detail: [
        { h: 'What a rising signal means', items: [
          'Many not-received on one product \u2192 a route or a supplier problem, not a CS problem.',
          'Many not-as-described on one product \u2192 the listing is overselling it; fix the listing.',
          'A spike on one account \u2192 check that account\u2019s dispatch and tracking before blaming the market.'] },
        { h: 'How a signal behaves', rows: [
          ['Where it sits', 'Above the greeting \u2014 signals are meant to be the loudest thing on a screen.'],
          ['How it leaves', 'When that person acknowledges it <b>with a comment</b>, or by itself after about four days even if nobody did.'],
          ['Money rows', 'Only to profit-cleared roles; a lister gets the returns card with counts and reasons and no money keys at all, laid out so those rows are absent rather than empty.'],
          ['An unknown item', 'Carries the listing\u2019s title and is shown as a title.'] ] }
      ],
      what: 'What the customer-service feed wants somebody to look at today, pinned until it is acknowledged.',
      who: 'CS, Team Lead, Management', source: 'The signals feed',
      flow: [
        { k: 'auto', t: 'A signal is raised and pinned above everything', d: 'Returns, cases, anything that has moved far enough to need eyes.' },
        { k: 'person', t: 'You acknowledge it with a comment and it comes down', d: 'For you, not for everybody. A signal nobody answers also drops off after about four days, so a quiet board is not proof that it was handled.' },
        { k: 'stop', t: 'Money rows are sent only to roles cleared for money', d: 'A lister receives the same returns card with counts and reasons and no money keys at all, and the card is built so those rows are absent rather than empty.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'A signal is meant to be <b>the loudest thing on the screen</b>, so it sits above the greeting.',
          'Where the listing number is unknown the signal carries the <b>title</b>, shown as a title.' ] }
      ] },

    { key: 'csDesk', label: 'Customer service desk', checked: '22 Dec 2026',
      detail: [
        { h: 'What it settles', rows: [
          ['Who answered', '<b>Not shown here.</b> A reply pressed here is only recorded while the desk is in test mode; the buyer does not get it.'],
          ['What it cost', '<b>Not shown per case.</b> The desk shows refund totals for today, this month and last month only.'],
          ['Whether it is closed', 'eBay\u2019s own status decides: a case eBay calls closed leaves this desk.'] ] },
        { h: 'What eBay is asked, live', rows: [
          ['Open cases', 'Every case, return and item-not-received, with the respond-by clock eBay itself is counting.'],
          ['Messages', 'Unanswered buyer messages, so nothing waits unseen.'],
          ['Seller standards', 'eBay\u2019s own verdict on the account, in their words.'],
          ['Violations', 'Printed <b>verbatim</b> \u2014 a reworded policy notice is one you cannot act on.'],
          ['Who may open it', 'CS plus Management and Ops Head, enforced server-side.'] ] },
        { h: 'How it differs from the other CS screens', items: [
          'This desk answers <b>\u201cwhat does eBay say right now\u201d</b>. The sheet-driven screens keep the human workflow.'] },
        { h: 'Before you decide', items: [
          '<b>Reply and Refund on this desk are in test mode</b> (read 22 December): the press is recorded, but <b>nothing goes to eBay and no money moves</b>. Do the real one on eBay, or through the refund box on the Customer service page. If they are armed later, Refund sends a full refund with no approval step.',
          'Formal cases, where eBay has stepped in, cannot be answered or refunded here; do those on eBay.'] }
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

    { key: 'csReplyDesk', label: 'CS Reply desk', checked: '22 Dec 2026',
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
          'The playbooks are the team\u2019s own, word for word, and Management, the Ops Head and the Team Lead edit them <b>in the portal</b> \u2014 they are not frozen in a document somebody has to re-upload.',
          '<b>Every copy is logged</b>, which is what makes usage a live dashboard instead of a guess.',
          'Money on these desks is <b>operational</b> \u2014 eBay refunds, AliExpress recoveries \u2014 and is labelled so; book profit stays on the Sales analysis pages.',
          'The same playbook is the house style of every drafted reply overnight, so the automatic and the human answers sound like one company.'] }
      ],
      what: 'The team\u2019s own reply playbook as a live desk \u2014 eighty scenarios, each with the message to send.',
      who: 'CS, Team Lead, Management, Ops Head', source: 'The playbook, kept in the Engine and editable in the portal',
      flow: [
        { k: 'person', t: 'You find the scenario', d: 'The playbook is the team\u2019s own, word for word.' },
        { k: 'person', t: 'You copy the reply', d: 'And every copy is logged, so what the team actually uses is visible rather than assumed.' },
        { k: 'person', t: 'Management, the Ops Head and the Team Lead can edit the playbook in the portal', d: 'It is not frozen in a document somebody has to re-upload.' },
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

    { key: 'csDefenseDesk', label: 'Defense desk', checked: '22 Dec 2026',
      detail: [
        { h: 'Defending without lying', items: [
          'Evidence first: the tracking, the listing wording, the photo the buyer sent.',
          'If we are wrong, pay quickly \u2014 a defended case we lose costs more than the refund did.',
          'Never argue a delivery that the tracking does not actually show.'] },
        { h: 'What it covers', rows: [
          ['Scenarios', '<b>69</b>, each with its own wording.'],
          ['Staged', 'An appeal that skips a stage is usually refused \u2014 so the order matters.'],
          ['When to use it', 'A defect, a case decided against us, a policy notice.'],
          ['Edited by', 'Management, the Ops Head and the Team Lead, in the portal. Every copy is logged.'] ] }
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
          'The wording is the team\u2019s own and is edited in the portal, by Management, the Ops Head or the Team Lead.' ] }
      ] },

    { key: 'csRecoveryDesk', label: 'AliExpress recovery', checked: '22 Dec 2026',
      detail: [
        { h: 'When it is worth claiming', items: [
          'The supplier sent the wrong item, nothing, or a broken one \u2014 with the evidence we already took for the buyer.',
          'Claim on the <b>AliExpress order</b>, not on the eBay case; they are separate clocks.',
          'Recovery never delays the buyer: the buyer is made right first, and the claim runs behind it.'] },
        { h: 'What it covers', rows: [
          ['Scenarios', '<b>39</b> \u2014 lost, broken, never sent, wrong item.'],
          ['The tracker', 'One per order, fed by the live order truth, so a recovery is followed to its end rather than opened and forgotten.'],
          ['The money', 'Operational, labelled as such, and kept out of the profit books.'] ] },
        { h: 'Before you decide', items: [
          'Refunded orders of the last 60 days with an AliExpress order number and no tracker are offered as candidates, biggest refund first; a tracker is opened by a person, not automatically.'] }
      ],
      what: 'Getting the money back from the supplier when an order goes wrong \u2014 with a tracker per order.',
      who: 'CS, Order Processors, Team Lead, Management, Ops Head', source: 'The recovery playbook plus the live order truth',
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

    { key: 'returns', label: 'Returns & INAD', checked: '22 Dec 2026',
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
      who: 'CS, Management, Ops Head', source: 'The returns workbook and the live central data',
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

    { key: 'refunds', label: 'Refunds', checked: '22 Dec 2026',
      detail: [
        { h: 'Judging a refund', items: [
          'Read the <b>order earning</b>, not the sale price \u2014 that is what the refund actually costs us.',
          'A partial refund keeps the sale and the feedback; a full one usually loses both. Choose deliberately.',
          'Refunds land late: the books missed every refund more than six days after sale until 16 December, which hid <b>1,095 refunds and \u00a310,108</b> since June.',
          'The 120-day walk exists because a refund can arrive months after the sale \u2014 so a closed month can still move.'] },
        { h: 'The two halves', rows: [
          ['Apply', 'CS, Team Lead, an Order Processor or Management: order, amount, reason, comment.'],
          ['Approve', 'Management or the Ops Head, who may change the amount. This covers requests made on this page only.'],
          ['Record', 'The approval becomes the handler\u2019s task by itself; recording the eBay refund completes it.'],
          ['The money half', 'Every refund <b>eBay actually paid back</b>: date to date, account to account, this month against last, with each one\u2019s history.'],
          ['Why both', 'The money half is eBay\u2019s own record, so a refund somebody forgot to record still appears.'] ] },
        { h: 'The fix of 16 December 2026', items: [
          'The books used to miss <b>every refund more than six days after the sale</b> \u2014 1,095 of them, \u00a310,108 since June \u2014 and counted the fee credit twice.',
          'Now an hourly <b>120-day walk</b> with explicit end dates (90-day cap) catches them; all 56 months were re-verified.'] },
        { h: 'Before you decide', items: [
          'Recording a refund here <b>does not send money</b>: the handler refunds on eBay first, then records it. The task has a 24-hour deadline.'] }
      ],
      what: 'Two things on one page: the request trail for a refund, and every refund eBay actually paid back.',
      who: 'CS applies \u00b7 Management approves \u00b7 a handler records', source: 'The request store and eBay\u2019s own finances feed',
      flow: [
        { k: 'person', t: 'A CS agent applies', d: 'The order, the amount, the reason, a comment.' },
        { k: 'person', t: 'Management approves or rejects', d: 'A rejection needs a reason, and the amount can be changed on approval.' },
        { k: 'auto', t: 'An approval becomes the handler\u2019s task by itself', d: 'Nobody has to remember to pass it on.' },
        { k: 'person', t: 'The handler records the eBay refund', d: 'Which completes the task.' },
        { k: 'auto', t: 'The money half shows what eBay really paid back', d: 'Date to date, account to account, this month against last, with the history of each one \u2014 read from eBay, not from the request list.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          '<b>Apply \u2192 approve \u2192 record.</b> Three steps, but the system does not insist on three people.',
          'The money half is <b>eBay\u2019s own record</b>, so a refund somebody forgot to record still appears.',
          'Refunds more than six days after the sale used to be missed entirely \u2014 the books now walk 120 days every hour to catch them.' ] }
      ] },

    { key: 'inbox', label: 'Inbox', checked: '22 Dec 2026',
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

    { key: 'feedback', label: 'Feedback', checked: '22 Dec 2026',
      detail: [
        { h: 'Acting on a bad one', items: [
          'Read it against the order: late, broken, or not as described each need a different answer.',
          'A revision request is asked once, politely, after the problem is actually fixed \u2014 not before.',
          'Repeated bad feedback on one product is a product decision, not a CS one.'] },
        { h: 'What it shows', rows: [
          ['Each account\u2019s card', 'Score and positive percentage, as the Seller Hub shows them.'],
          ['Counts', 'Positive, neutral and negative for today \u00b7 yesterday \u00b7 30 days.'],
          ['Every negative', 'In full \u2014 the score alone never tells you what to fix.'],
          ['On arrival', 'eBay is read <b>once an hour, at ten to</b>. A new negative letters Management and CS then, so it can be up to an hour old.'] ] }
      ],
      what: 'Every account\u2019s feedback score, how today, yesterday and the last thirty days went, and the full text of every negative.',
      who: 'CS, Team Lead, Management, Ops Head', source: 'eBay\u2019s own feedback',
      flow: [
        { k: 'auto', t: 'Each account\u2019s card is read from eBay', d: 'Score and positive percentage, as the Seller Hub shows them.' },
        { k: 'auto', t: 'Positive, neutral and negative are counted', d: 'Today, yesterday, and over thirty days.' },
        { k: 'auto', t: 'A negative letters Management and CS at the next hourly read', d: 'Before anybody opens this page \u2014 the page is where you then read the whole thing.' },
        { k: 'person', t: 'You read the detail and answer it', d: 'A negative is a case, not a statistic.' }
      ],
      bullets: [
        { h: 'Rules', items: [
          'Negatives are <b>letter-ed within the hour</b>. A feedback the buyer changes later is letter-ed to Management too.',
          'The full text of every negative is kept \u2014 the score alone never tells you what to fix.' ] }
      ] },

    { key: 'tools', label: 'Tools', checked: '22 Dec 2026',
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

    { key: 'rules', label: 'Rules & SOPs', checked: '22 Dec 2026',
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
        { k: 'person', t: 'Management writes or changes a rule', d: 'It is delivered at once to the department it was written for, or to everybody if it is marked for all.' },
        { k: 'person', t: 'Everybody reads it here', d: 'One place, so nobody is following a version from a chat message.' },
        { k: 'stop', t: 'This is the company\u2019s law, not the system\u2019s', d: 'What <b>people</b> must do. All instructions \u2014 the page you are reading \u2014 is what the <b>system</b> does. The two sit side by side in the Library on purpose.' }
      ],
      bullets: [
        { h: 'The difference, in one line', items: [
          '<b>Rules &amp; SOPs</b> = how we work. <b>All instructions</b> = how the portal works.',
          'The rota lives on the same file, for Management and the Ops Head.' ] }
      ] },

    { key: 'overviewExtras', label: 'Extras \u00b7 Live listings', checked: '22 Dec 2026',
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

    { key: 'instructions', label: 'All instructions (this page)', checked: '22 Dec 2026',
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
        { k: 'person', t: 'You press a department, then a page\u2019s box', d: 'Its rules open <b>below the boxes</b>, from the plain idea at the top to the detail at the bottom. Press the box again, or Close, to put them away.' },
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

    { key: 'clock', label: 'The clock behind everything', checked: '29 Dec 2026',
      detail: [
        { h: 'Why the slots are where they are', rows: [
          ['Nothing heavy in UK daytime', 'The office is working; the sheets are being written by people.'],
          ['00:01', 'INR escalations \u2014 the first legal minute of the day.'],
          ['02:10', 'The self-test, after the books have closed and before anybody reads them. Every failed check becomes a letter to Management.'],
          ['06:00', 'Advertising revisions \u2014 the first minute outside quiet hours.'],
          ['Midnight UK', 'The lister top-up to twelve, so desks are full when the day starts.'],
          ['03:00 UK', 'The buying day turns. What the second shift buys <b>before</b> 03:00 belongs to the <b>day before</b>; after 03:00 it is the new day.'] ] },
        { h: 'When a slot is missed', items: [
          'A nightly job that has not run in 26 hours is re-run by the sentinel \u2014 once.',
          'If it is still missing, that is a failure, not a delay, and the 02:10 self-test files a letter for it.',
          'Every decision on this clock is <b>UK time</b>, Europe/London, and that includes what counts as midnight.'] },
        { h: 'Every two minutes', rows: [
          ['The advertising sampler', 'Takes a reading of every watched listing.'],
          ['Customer service', 'Each account\u2019s eBay inbox is checked; a pressed refund still waiting is finished.'],
          ['Order costs', 'Refreshed on the Order processing board.'] ] },
        { h: 'Every five and fifteen minutes', rows: [
          ['Every 5 minutes', 'Orders, ad data and open cases synced \u00b7 the CPC audit \u00b7 the tracking board warmed.'],
          ['At :04, :09, :14\u2026', 'Parcels traced \u00b7 live traffic sampled \u00b7 the advertising pages warmed.'],
          ['Every 15 minutes', 'Reports relayed to the sheets \u00b7 ended listings marked \u00b7 violations \u00b7 sleep watch \u00b7 tracking backfill \u00b7 supplier links \u00b7 go-live fill \u00b7 hunt sourcing fill \u00b7 alternatives for four listings with a dead supplier.'],
          ['At :09, :19, :29\u2026', 'Up to three supplier links: up to twenty active listings with an empty slot.'],
          ['At :01 past each quarter', 'The advertising peak switch.'] ] },
        { h: 'Every hour', rows: [
          [':00', 'Peak plan \u00b7 lister top-up \u00b7 finances \u00b7 customer service \u00b7 returns sheet feed \u00b7 stock \u00b7 late deliveries \u00b7 standards.'],
          [':20', 'Roll-ups and the traffic quota.'],
          [':30', 'Revision watch \u00b7 standards \u00b7 the unprocessed-order chase \u00b7 the CS refund box.'],
          [':32 \u00b7 :33', 'Supplier fill and the no-supplier scan \u00b7 alert acknowledgements, the uncampaigned digest, the dark-account watch and the renewal of the AliExpress connection.'],
          [':37 \u00b7 :40', 'The hourly advertising rule \u00b7 listings and traffic from eBay.'],
          [':50', 'Marketing \u00b7 feedback \u00b7 alerts \u00b7 policy scan.'] ] },
        { h: 'Overnight', rows: [
          ['00:01', 'Advertising night pause (midnight) \u2014 state stored first, every CPC ad paused.'],
          ['23:30', 'The advertising day boundary.'],
          ['00:01 \u00b7 00:05', 'Customer-service escalation \u00b7 the resume and the new-listing campaigns.'],
          ['02:10', 'Roll-ups, the backup job, the ad reports, seller standards, the self-test and the security sweep.'],
          ['03:00', 'The buying day turns; order costs then refresh every 10 minutes until 09:00.'],
          ['05:20 \u00b7 05:55', 'Advertising truth, profiles, forecast, report and ROAS \u00b7 decisions, carry, analyst and apply.'],
          ['07:01', 'Everything restored exactly as it was at midnight.'] ] },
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
        { k: 'auto', t: 'Overnight', d: '23:30 the day boundary \u00b7 00:01 the advertising night pause (midnight) and the customer-service escalation \u00b7 00:05 the resume and new-listing campaigns \u00b7 02:10 the validation battery and the backup \u00b7 03:00 the buying day turns \u00b7 05:20 and 05:55 the advertising analysis \u00b7 07:01 everything restored as it stood at midnight.' },
        { k: 'stop', t: 'Two jobs may write to eBay \u2014 and only two', d: 'The advertising sampler and the peak switch. Each has an invocation of its own so a busy slot can never starve it, and neither may act inside the quiet hours 22:00\u201306:00.' }
      ],
      bullets: [
        { h: 'Why the timings look odd', items: [
          'A job that can <b>write to eBay</b> is never put in a crowded slot \u2014 if the slot runs out of budget, the write would silently never happen.',
          'The slot only <b>offers</b> a turn; whether the job takes it depends on the quota eBay states and on the part of the day.',
          'A missed tick costs nothing: the job compares what it wants with what it believes and puts things right on the next tick, rather than replaying a missed boundary.' ] },
        { h: 'Healing', items: [
          'An hourly sentinel re-runs any nightly job gone stale past <b>26 hours</b>.',
          'The nightly Google backup works in parts and carries on from the row it reached; it counts as done only when all 49 tables and tabs are in.',
          'A table that fails twice letters Management by itself, and the battery rings if no complete backup lands within 26 hours.' ] }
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
    '.ix-dcard.on{border-color:var(--dc);background:var(--dsoft)}.ix-open{margin-top:24px;scroll-margin-top:16px}',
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
    '.ix-md{font-size:13px;line-height:1.72;color:var(--text-2);font-weight:600;max-width:940px;overflow-wrap:anywhere}',
    '.ix-md h2,.ix-md h3{color:var(--text);font-size:20px;letter-spacing:-.02em;margin:30px 0 10px}',
    '.ix-md h4,.ix-md h5{color:var(--text);font-size:14px;margin:18px 0 6px}.ix-md b{color:var(--text)}',
    '.ix-md p{margin:9px 0}.ix-md ul,.ix-md ol{margin:8px 0;padding-left:22px}.ix-md li{margin:6px 0}',
    '.ix-md code{font-size:11.5px;background:rgba(255,255,255,.06);border-radius:5px;padding:1px 5px;color:var(--text)}',
    '.ix-md pre{font-size:11.5px;line-height:1.6;background:var(--bg1);border:1px solid var(--gold-line);border-radius:12px;',
    '  padding:13px 15px;overflow-x:auto;white-space:pre-wrap;color:var(--text-2);max-height:460px;overflow-y:auto}',
    '.ix-scroll{overflow-x:auto;margin:12px 0}.ix-md table{border-collapse:collapse;width:100%;font-size:12.5px;overflow-wrap:normal}',
    '.ix-md th,.ix-md td{border:1px solid var(--gold-line);padding:8px 11px;text-align:left;vertical-align:top}.ix-md th{color:var(--text)}',
    '.ix-rbx,.ix-rebuild{border:1px solid var(--gold-line);border-radius:14px;background:var(--panel);overflow:hidden;max-width:940px}',
    '.ix-rebuild{margin-top:26px}.ix-rbx>*+*{border-top:1px solid var(--gold-line)}',
    '.ix-rbf,.ix-rbx summary,.ix-rebuild>summary{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;padding:10px 16px;font-size:12.5px}',
    '.ix-rbx summary,.ix-rebuild>summary{cursor:pointer}.ix-rbx summary:hover,.ix-rebuild>summary:hover{background:var(--acc-soft)}',
    '.ix-rbx b,.ix-rebuild>summary b{color:var(--text);font-weight:800;overflow-wrap:anywhere}.ix-rbx span,.ix-rebuild>summary span{color:var(--text-3);font-weight:600;overflow-wrap:anywhere}',
    '.ix-rbx details>.ix-md,.ix-rebuild>.ix-md{padding:4px 16px 16px}',
    '.ix-rbtop{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:18px;font-size:12px;color:var(--text-3);font-weight:600}',
    '.ix-dl-btn{display:inline-block;border:1px solid var(--gold-line-hi);background:var(--panel-2);color:var(--text);font:inherit;font-size:12.5px;',
    '  font-weight:800;border-radius:999px;padding:9px 18px;text-decoration:none;cursor:pointer}.ix-dl-btn:hover{border-color:var(--acc)}',
    '.ix-rbhero{border:1px solid var(--gold-line);border-radius:16px;background:var(--panel);padding:18px 20px;margin-top:14px;font-size:13px;color:var(--text-2);font-weight:600;line-height:1.7}',
    '.ix-rbhero b{font-size:16px;color:var(--text)}.ix-rbhero p{margin:5px 0 0}',
    '.ix-two{display:grid;grid-template-columns:1.02fr .98fr;gap:30px;align-items:start}',
    '.ix-two .ix-flow,.ix-two .ix-bl{max-width:none}',

    /* motion + small screens */
    '.rv{opacity:0;transform:translateY(16px)}',
    '.rv.in{opacity:1;transform:none;transition:opacity .55s cubic-bezier(.2,.8,.2,1),transform .55s cubic-bezier(.2,.8,.2,1)}',
    '.ix-note{border:1px solid var(--gold-line);border-left:3px solid var(--gold-b);border-radius:14px;',
    '  background:var(--panel-2);padding:14px 17px;font-size:12.5px;color:var(--text-2);font-weight:600;',
    '  line-height:1.7;margin-top:30px}.ix-note b{color:var(--text)}',
    '@media(max-width:1080px){',
    '  .ix{grid-template-columns:minmax(0,1fr);gap:16px}',
    '  .ix-rail{position:static;max-height:none;overflow:visible}',
    '  .ix-two{grid-template-columns:1fr;gap:12px}',
    '  .ix-hero h1{font-size:30px}.ix-cover h2{font-size:24px}.ix-hero{padding:26px 22px 24px}',
    '  .ix-cover{padding:22px 20px 20px}}'
  ].join(''));

  /* ------------------------------------------------------------------ REBUILD THE SYSTEM (owner, 22 Dec 2026)
     "If everything is wiped out, what is presented here must be enough to stand the whole system up again."
     These chapters are not typed. scripts/blueprint.py reads them out of the source on every build and writes
     blueprint/blueprint.json (read here, only when a chapter or a page's rebuild sheet is opened) and
     blueprint/M98M-rebuild-blueprint.md (the download). Only docs/REBUILD.md is written by hand. */
  var RBF = { json: 'blueprint/blueprint.json', md: 'blueprint/M98M-rebuild-blueprint.md' };
  var RB = { d: null, p: null, q: '', rows: [] };
  var WHO = { any: 'any approved person (many check the role again inside)', mgmt: 'Management and Ops Head', 'public': 'anyone, before sign-in', sync: 'the sync key', splkey: 'the supplier reader\u2019s key', cskey: 'the customer-service key', tracking: 'the tracking key', sheet: 'the sheet scripts\u2019 key', aekey: 'the order door\u2019s key' };
  var CHAPTERS = [
    { key: 'rbRead', label: 'Start here: the rebuild guide', what: 'What is needed, the order to rebuild in with a check after each step, every key by name, how changes go live, the backups, and the money rules.' },
    { key: 'rbDb', label: 'The database', what: 'Every table with its exact columns and indexes, and whether the nightly copy to Google Sheets includes it.' },
    { key: 'rbClock', label: 'Every timed job', what: 'The full timetable, and for each job what it does, the tables it touches and the eBay services it calls.' },
    { key: 'rbActions', label: 'Every Engine action', what: 'Each request the Engine answers: who may make it, what it takes, what it does and which tables it uses.' },
    { key: 'rbGoogle', label: 'The Google side', what: 'Every script module and action, the staff database\u2019s tabs and columns, the starting settings and the triggers.' },
    { key: 'rbSheets', label: 'The sheet columns', what: 'The exact column names the portal reads and writes in the working sheets, misspellings included.' },
    { key: 'rbPages', label: 'Every page, technically', what: 'Each screen: its file, who may open it, and every request it makes.' },
    { key: 'rbSettings', label: 'Every setting and threshold', what: 'The constants in the Engine with their values and reasons, the switches, and the colours of the design.' }
  ];
  function rbLoad() {
    if (RB.d) { return Promise.resolve(RB.d); }
    if (!RB.p) {
      RB.p = fetch(RBF.json + '?v=' + encodeURIComponent(typeof BUILD === 'string' ? BUILD : '')).then(function (r) {
        if (!r.ok) { throw new Error('the file did not open (' + r.status + ')'); }
        return r.json();
      }).then(function (d) { RB.d = d; return d; });
      RB.p.catch(function () { RB.p = null; });
    }
    return RB.p;
  }
  function rbInl(s) {
    return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
  }
  function rbMd(t) {
    var L = String(t || '').split(/\r?\n/), h = '', i = 0, m, list = '';
    function shut() { if (list) { h += '</' + list + '>'; list = ''; } }
    function cells(x) { return x.trim().replace(/^\|/, '').replace(/\|$/, '').split('|'); }
    while (i < L.length) {
      var x = L[i];
      if (/^```/.test(x)) { shut(); var c = []; i++; while (i < L.length && !/^```/.test(L[i])) { c.push(L[i]); i++; } h += '<pre>' + esc(c.join('\n')) + '</pre>'; i++; continue; }
      if (/^\s*\|/.test(x) && /^\s*\|[\s:|-]+\|?\s*$/.test(L[i + 1] || '')) {
        shut(); h += '<div class="ix-scroll"><table><tr>' + cells(x).map(function (q) { return '<th>' + rbInl(q.trim()) + '</th>'; }).join('') + '</tr>'; i += 2;
        while (i < L.length && /^\s*\|/.test(L[i])) { h += '<tr>' + cells(L[i]).map(function (q) { return '<td>' + rbInl(q.trim()) + '</td>'; }).join('') + '</tr>'; i++; }
        h += '</table></div>'; continue;
      }
      if ((m = /^(#{1,6})\s+(.*)$/.exec(x))) { shut(); h += '<h' + Math.min(5, m[1].length + 1) + '>' + rbInl(m[2]) + '</h' + Math.min(5, m[1].length + 1) + '>'; i++; continue; }
      if ((m = /^\s*(?:[-*]|(\d+)\.)\s+(.*)$/.exec(x))) {
        var w = m[1] ? 'ol' : 'ul', body = m[2]; if (list !== w) { shut(); h += '<' + w + '>'; list = w; }
        while (/^\s{2,}\S/.test(L[i + 1] || '') && !/^\s*(?:[-*]|\d+\.)\s/.test(L[i + 1])) { i++; body += ' ' + L[i].trim(); }
        h += '<li>' + rbInl(body) + '</li>'; i++; continue;
      }
      if (!x.trim()) { shut(); i++; continue; }
      shut(); var p = [x]; while (L[i + 1] && L[i + 1].trim() && !/^\s*(\||#|```|[-*]\s|\d+\.\s)/.test(L[i + 1])) { i++; p.push(L[i]); }
      h += '<p>' + rbInl(p.join(' ')) + '</p>'; i++;
    }
    shut(); return '<div class="ix-md">' + h + '</div>';
  }
  function rbKv(k, v) { return v ? '<div class="k">' + k + '</div><div class="v">' + v + '</div>' : ''; }
  function rbCodes(a) { return (a || []).map(function (x) { return '<code>' + esc(x) + '</code>'; }).join(' '); }
  function rbSql(t) {
    if (t.from === 'recovered') { return ''; }
    return 'CREATE TABLE IF NOT EXISTS ' + t.n + ' ' + t.ddl + ';' + (t.add || []).map(function (c) { return '\nALTER TABLE ' + t.n + ' ADD COLUMN ' + c + ';'; }).join('') +
      (t.idx || []).map(function (x) { var u = x.indexOf('UNIQUE ') === 0; x = u ? x.slice(7) : x; var s = x.indexOf(' ');
        return '\nCREATE ' + (u ? 'UNIQUE ' : '') + 'INDEX IF NOT EXISTS ' + x.slice(0, s) + ' ON ' + t.n + ' ' + x.slice(s + 1) + ';'; }).join('');
  }
  /* one openable row: g group, n name, s the short line beside it, b() its body (built only when opened) */
  function rbRows(key, B) {
    var E = B.engine, S = B.sheets, o = [], kept = {};
    S.backed.forEach(function (t) { kept[t] = 1; });
    if (key === 'rbDb') { E.tables.forEach(function (t) { o.push({ g: 'Tables', n: t.n, s: (kept[t.n] ? 'copied nightly' : 'not in the nightly copy') + (t.from === 'recovered' ? ' \u00b7 types not recorded' : ''), x: (t.ddl || '') + ' ' + (t.cols || []).join(' '), b: function () {
      return t.from === 'recovered' ? '<p>The source has no CREATE TABLE for this one. These columns are taken from the statements that write to it, so their types are not known here.</p><p>' + rbCodes(t.cols) + '</p>' + (t.keys.length ? '<p>Unique on ' + rbCodes(t.keys) + '</p>' : '') : '<pre>' + esc(rbSql(t)) + '</pre>'; } }); }); }
    if (key === 'rbClock') {
      E.slots.forEach(function (t) { o.push({ g: 'The timetable (UTC)', n: t.cron, s: t.jobs.join(' \u00b7 '), x: '', flat: 1 }); });
      E.jobs.forEach(function (j) { o.push({ g: 'The jobs', n: j.n, s: j.slots.join('   '), x: j.c + ' ' + j.t.join(' '), b: function () {
        return '<p>' + esc(j.c || 'The source carries no note for this job.') + '</p><div class="ix-dl">' + rbKv('Runs at (UTC)', rbCodes(j.slots)) + rbKv('Tables', rbCodes(j.t)) + rbKv('eBay services', rbCodes(j.e)) + rbKv('In the code', 'engine/worker.js, line ' + j.l) + '</div>'; } }); });
    }
    if (key === 'rbActions') { E.actions.forEach(function (a) { o.push({ g: 'Actions', n: a.n, s: WHO[a.auth] || a.auth, x: a.c + ' ' + a.t.join(' '), b: function () { return rbAct(a); } }); }); }
    if (key === 'rbGoogle') {
      S.triggers.forEach(function (t) { o.push({ g: 'Triggers made by code (the rest are in the guide, A6)', n: t.fn, s: 'every ' + t.every.toLowerCase(), x: '', flat: 1 }); });
      S.db_tabs.forEach(function (t) { o.push({ g: 'The staff database: its tabs', n: t.n, s: t.cols.length + ' columns', x: t.cols.join(' '), b: function () { return '<ol><li>' + t.cols.map(esc).join('</li><li>') + '</li></ol>'; } }); });
      S.modules.forEach(function (m) { o.push({ g: 'Modules', n: m.f, s: '', x: m.c, b: function () { return '<p>' + esc(m.c || 'No note in the source.') + '</p>'; } }); });
      S.actions.forEach(function (a) { o.push({ g: 'Actions', n: a.n, s: (WHO[a.auth] || a.auth) + ' \u00b7 ' + a.f, x: a.c, b: function () { return '<p>' + esc(a.c || 'No note in the source.') + '</p>'; } }); });
      S.defaults.forEach(function (c) { o.push({ g: 'Starting settings', n: c.k, s: c.v || '(empty)', x: '', flat: 1 }); });
      S.props.forEach(function (p) { o.push({ g: 'Script Properties (names only)', n: p, s: '', x: '', flat: 1 }); });
    }
    if (key === 'rbPages') { B.pages.forEach(function (p) { o.push({ g: 'Pages', n: p.label, s: '#' + p.k + (p.hidden ? ' \u00b7 not in the sidebar' : ''), x: p.k + ' ' + p.c, b: function () { return rbView(p, B); } }); }); }
    if (key === 'rbSettings') {
      E.consts.forEach(function (c) { o.push({ g: 'Constants in the Engine', n: c.n, s: c.v.length < 70 && c.v.indexOf('\n') < 0 ? c.v : '', x: c.v + ' ' + c.c, b: function () { return '<pre>' + esc(c.v) + '</pre>' + (c.c ? '<p>' + esc(c.c) + '</p>' : ''); } }); });
      E.config.forEach(function (c) { o.push({ g: 'Switches and settings kept in portal_config', n: c, s: '', x: '', flat: 1 }); });
      E.env.forEach(function (c) { o.push({ g: 'Values the Engine reads from Cloudflare (names only)', n: c, s: '', x: '', flat: 1 }); });
      B.tokens.forEach(function (t) { o.push({ g: 'Design colours and sizes', n: t[0], s: t[1], x: '', flat: 1 }); });
    }
    return o;
  }
  function rbAct(a) {
    return '<p>' + esc(a.c || 'The source carries no note for this action.') + '</p><div class="ix-dl">' + rbKv('Who may call it', esc(WHO[a.auth] || a.auth) + (a.roles && a.roles.length ? '. Roles named inside: ' + esc(a.roles.join(', ')) : '')) +
      rbKv('Takes', rbCodes(a['in'])) + rbKv('Tables', rbCodes(a.t)) + rbKv('eBay services', rbCodes(a.e)) + rbKv('In the code', 'engine/worker.js, line ' + a.l) + '</div>';
  }
  function rbView(p, B) {
    var by = {}, gs = {}, tb = {}, h;
    B.engine.actions.forEach(function (a) { by[a.n] = a; }); B.sheets.actions.forEach(function (a) { gs[a.n] = a; });
    p.eng.forEach(function (n) { ((by[n] || {}).t || []).forEach(function (t) { tb[t] = 1; }); });
    function calls(list, src) { return list.map(function (n) { var a = src[n] || {}, c = String(a.c || ''); return '<li><code>' + esc(n) + '</code> ' + esc(c.length > 260 ? c.slice(0, 260) + '\u2026' : c) + '</li>'; }).join(''); }
    h = '<div class="ix-dl">' + rbKv('Address', '<code>#' + esc(p.k) + '</code>') + rbKv('File', '<code>' + esc(p.f) + '</code>' + (p.shared > 1 ? ' (shared with ' + (p.shared - 1) + ' more, so the requests below are the whole file\u2019s)' : '')) + rbKv('Roles', esc(p.roles.join(', '))) + rbKv('Tables behind it', rbCodes(Object.keys(tb).sort())) + '</div>';
    if (p.eng.length) { h += '<h4>What it asks the Engine</h4><ul>' + calls(p.eng, by) + '</ul>'; }
    if (p.gs.length) { h += '<h4>What it asks the Google side</h4><ul>' + calls(p.gs, gs) + '</ul>'; }
    if (!p.eng.length && !p.gs.length) { h += '<p>It asks neither server for anything of its own.</p>'; }
    return h + (p.c ? '<h4>The note at the top of its file</h4><p>' + esc(p.c) + '</p>' : '');
  }
  function rbList() {
    var box = document.getElementById('ixRbList'); if (!box) { return; }
    var q = RB.q.trim().toLowerCase(), h = '', g = '', n = 0, open = '';
    RB.rows.forEach(function (r, i) {
      if (q && (r.n + ' ' + r.s + ' ' + r.x).toLowerCase().indexOf(q) < 0) { return; }
      n++;
      if (r.g !== g) { g = r.g; h += open + '<div class="ix-h" style="margin-top:22px">' + esc(g) + '</div><div class="ix-rbx">'; open = '</div>'; }
      h += r.flat ? '<div class="ix-rbf"><b>' + esc(r.n) + '</b><span>' + esc(r.s) + '</span></div>' : '<details data-r="' + i + '"><summary><b>' + esc(r.n) + '</b><span>' + esc(r.s) + '</span></summary><div class="ix-md"></div></details>';
    });
    box.innerHTML = n ? h + open : '<div class="ix-note">Nothing here matches that word.</div>';
  }
  function rbGet() { return '<a class="ix-dl-btn" href="' + RBF.md + '" download>Download the whole document</a>'; }
  function rbFail(e) { return '<div class="ix-note"><b>The specification did not load.</b> ' + esc(String(e && e.message || e)) + '. Reload the page to try again.</div>'; }
  function rbChapter(sec) {
    return '<div class="ix-cover"><s></s><div class="ix-crumb">Rebuild the system<button class="ix-back" data-back="1" style="margin-left:auto">Close \u2715</button></div><h2>' + esc(sec.label) + '</h2><p class="ix-lead">' + esc(sec.what) + '</p>' +
      '<div class="ix-rbtop">' + rbGet() + '<span id="ixRbStamp"></span></div></div><div id="ixRbBody"><div class="spinner"></div></div>';
  }
  function rbPaint(sec) {
    rbLoad().then(function (B) {
      var b = document.getElementById('ixRbBody'), st = document.getElementById('ixRbStamp'); if (!b || IX.sec !== sec.key) { return; }
      if (st) { st.textContent = 'Read from the source at build ' + B.stamp; }
      if (sec.key === 'rbRead') { b.innerHTML = rbMd(B.chapters); return; }
      if (sec.key === 'rbSheets') { b.innerHTML = rbMd(B.contract); return; }
      RB.q = ''; RB.rows = rbRows(sec.key, B);
      b.innerHTML = '<input class="ix-find" id="ixRbFind" type="search" style="max-width:420px" placeholder="Search these ' + RB.rows.length + ' entries\u2026"><div id="ixRbList"></div>';
      document.getElementById('ixRbFind').addEventListener('input', function () { RB.q = this.value || ''; rbList(); });
      rbList();
    }).catch(function (e) { var b = document.getElementById('ixRbBody'); if (b && IX.sec === sec.key) { b.innerHTML = rbFail(e); } });
  }
  /* the rebuild sheet under every page's own rules */
  function rbSheet(sec) {
    return '<details class="ix-rebuild" id="ixRbPage"><summary><b>Technical sheet: how to rebuild this page</b><span>its file, roles, every request it makes and the tables behind it</span></summary><div class="ix-md"><div class="spinner"></div></div></details>';
  }
  function rbSheetBody(sec, B) {
    var p = null, j; B.pages.forEach(function (x) { if (x.k === sec.key) { p = x; } });
    if (p) { return rbView(p, B); }
    if (sec.key === 'ppc') {
      j = B.engine.jobs.filter(function (x) { return x.n.indexOf('adtoolPpc') === 0; });
      return '<p>These rules have no screen of their own. They run as timed jobs, and their switches are on the Ads command centre.</p><ul>' + j.map(function (x) { return '<li><code>' + esc(x.n) + '</code> ' + rbCodes(x.slots) + ' ' + esc(x.c) + '</li>'; }).join('') + '</ul><h4>The figures</h4>' +
        B.engine.consts.filter(function (c) { return c.n === 'ADTOOL_PPC'; }).map(function (c) { return '<pre>' + esc(c.v) + '</pre>'; }).join('');
    }
    if (sec.key === 'clock') { return '<p>The full timetable and every job are in the chapter <b>Every timed job</b>, under Rebuild the system.</p>'; }
    return '<p>This screen is part of the portal\u2019s own shell, <code>src/shell.html</code>, not a separate page file.</p>';
  }
  function rbToggle(e) {
    var d = e.target; if (!d || !d.open || !d.querySelector) { return; }
    var box = d.querySelector('.ix-md');
    if (d.id === 'ixRbPage') {
      var sec = ixOf(IX.sec); if (!sec || d.getAttribute('data-done')) { return; }
      rbLoad().then(function (B) { box.innerHTML = rbSheetBody(sec, B); d.setAttribute('data-done', '1'); }).catch(function (er) { box.innerHTML = rbFail(er); });
      return;
    }
    var r = RB.rows[Number(d.getAttribute('data-r'))]; if (r && r.b && box && !box.innerHTML) { box.innerHTML = r.b(); }
  }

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

  function ixOf(k) { for (var i = 0; i < SECTIONS.length; i++) { if (SECTIONS[i].key === k) { return SECTIONS[i]; } }
    for (i = 0; i < CHAPTERS.length; i++) { if (CHAPTERS[i].key === k) { return CHAPTERS[i]; } } return null; }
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
      '<div class="ix-stat"><b>22 Dec 2026</b><span>last checked</span></div></div></div>';
    h += '<div class="ix-start rv"><b>Press a department on the left.</b> Its pages open underneath it, ' +
      'and as boxes here \u2014 press one and the whole of that page\u2019s rules open below: what it does, who may ' +
      'open it, the workflow station by station, the rules in short, and the detail sheet with every figure, ' +
      'timing and exact word it runs on. Or search, and every rule on every page is read at once.</div>' +
      '<div class="ix-rbhero rv"><div><b>If everything were lost</b><p>The complete specification: database, timetable, every action, every page, every setting, and the order to rebuild them in. ' +
      'Keep a copy somewhere other than the portal.</p></div><div class="ix-rbtop"><button class="ix-dl-btn" data-k="rbRead">Open the rebuild guide</button>' + rbGet() + '</div></div>';
    return h;
  }

  /* one box a page. With a page open the boxes stand still (no second entrance) and the open one is marked */
  function ixBox(sec, d, i, text) {
    var on = IX.sec === sec.key;
    return '<button class="ix-dcard rv' + (IX.sec ? ' in' : '') + (on ? ' on' : '') + '" data-k="' + sec.key + '" aria-expanded="' + (on ? 'true' : 'false') + '" style="--dc:' + (d ? HUE[d.hue] : 'var(--gold-b)') +
      ';--dsoft:' + (d ? SOFT[d.hue] : 'rgba(233,169,60,.12)') + (IX.sec ? '' : ';transition-delay:' + (i * 0.03).toFixed(2) + 's') + '"><s></s><b>' + esc(sec.label) + '</b><span>' + text + '</span></button>';
  }

  function ixDeptView(d) {
    var keys = ixLive(d), h, i, sec;
    h = '<div class="ix-covernav rv' + (IX.sec ? ' in' : '') + '"><b>' + esc(d.name) + '</b><u>' + keys.length +
      (keys.length === 1 ? ' page' : ' pages') + ' \u00b7 press a box, its rules open below</u></div><div class="ix-cards">';
    for (i = 0; i < keys.length; i++) {
      sec = ixOf(keys[i]);
      h += ixBox(sec, d, i, ixPlain(sec.what));
    }
    return h + '</div>';
  }

  function ixPage(sec) {
    var d = ixDept(sec.key), keys = d ? ixLive(d) : [], at = keys.indexOf(sec.key) + 1, i;
    var h = '<div class="ix-cover"><s></s><div class="ix-crumb">' +
      (d ? esc(d.name) : 'The portal') + (at ? '<u>page ' + at + ' of ' + keys.length + '</u>' : '') +
      '<button class="ix-back" data-back="1" style="margin-left:auto">Close \u2715</button></div>' +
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
    return h + rbSheet(sec);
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
      h += ixBox(hits[i], ixDept(hits[i].key), i, ixSnip(hits[i], q));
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
    if (sec) { m.innerHTML = (q ? ixResults(q) : d ? ixDeptView(d) : '') + '<div class="ix-open" id="ixOpen">' + (sec.flow ? ixPage(sec) : rbChapter(sec)) + '</div>'; if (sec.flow) { ixSlide(); } else { rbPaint(sec); } }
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
        /* Close, or the open box pressed again: back to the boxes alone */
        if (el.getAttribute('data-back') || (k && k === IX.sec && el.classList.contains('ix-dcard'))) {
          IX.sec = ''; ixAll();
          var top = document.getElementById('ixMain'); if (top) { top.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
          return;
        }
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
          var mn = document.getElementById('ixOpen');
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
      root.addEventListener('toggle', rbToggle, true);   /* toggle does not bubble */
      window.addEventListener('resize', ixSlide);
      ixAll();
    }
  };

})();

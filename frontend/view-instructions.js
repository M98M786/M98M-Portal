/* view-instructions.js — ALL INSTRUCTIONS (owner, 21 December 2026).
 *
 * "Build a new page inside the portal titled All Instructions, holding every rule and regulation
 *  that plays behind each of the pages in my sidebar. Give me the whole detail as workflow graphs
 *  and, separately, as bullet points — I must be able to read it either way. The workflow must be
 *  simple enough for a fifteen-year-old, nothing confusing, and kept up to date as we change the
 *  system."
 *
 * One page, no engine call: everything on it is written here, so it opens instantly and still
 * works when a feed is down. Each section carries the date it was last checked against the code.
 *
 * THE LAW FOR WHOEVER COMES NEXT (also written into CLAUDE.md at the repo root): when a rule,
 * a timing, a threshold or a page changes, the matching entry in SECTIONS below changes in the
 * same commit. A rule that runs and is not written here is a rule nobody can follow.
 *
 * CSS prefix `ix-` (shared-view-file law).
 */
(function () {
  'use strict';

  var IX_ROLES = '*';            /* everyone may read the instructions of the pages they can open */
  var IX = { sec: '', mode: '' };  /* nothing is shown until a page and a way of reading it are pressed */

  VIEW_CSS.push([
    '.ix-wrap{max-width:1180px}',
    '.ix-boxes{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}',
    '.ix-box{background:var(--panel);border:1px solid var(--gold-line);color:var(--text-2);border-radius:10px;',
    '  padding:9px 14px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;transition:all .14s}',
    '.ix-box:hover{border-color:var(--gold-line-hi);color:var(--text)}',
    '.ix-box.on{color:var(--gold-ink);background:var(--gold-b);border-color:var(--gold-b)}',
    '.ix-lab{font-size:10px;text-transform:uppercase;letter-spacing:.09em;color:var(--text-3);font-weight:800;margin:0 0 7px}',
    '.ix-empty{border:1px dashed var(--gold-line);border-radius:14px;padding:38px 20px;text-align:center;',
    '  color:var(--text-3);font-size:13px;font-weight:600}',
    '.ix-head{border:1px solid var(--gold-line);border-radius:14px;background:var(--panel-2);padding:16px 18px;margin:16px 0}',
    '.ix-head h2{font-size:18px;font-weight:800;margin:0 0 4px}',
    '.ix-head .ix-what{font-size:13.5px;color:var(--text-2);font-weight:600;line-height:1.6}',
    '.ix-meta{display:flex;gap:16px;flex-wrap:wrap;margin-top:10px;font-size:11px;color:var(--text-3);font-weight:700}',
    '.ix-meta b{color:var(--text-2)}',

    /* ---- the workflow: one column of boxes joined by a line, read top to bottom ---- */
    '.ix-flow{margin:4px 0 8px;padding:6px 2px}',
    '.ix-step{position:relative;padding-left:58px;padding-bottom:18px}',
    '.ix-step:last-child{padding-bottom:4px}',
    '.ix-step:before{content:"";position:absolute;left:19px;top:34px;bottom:-4px;width:2px;background:var(--gold-line)}',
    '.ix-step:last-child:before{display:none}',
    '.ix-num{position:absolute;left:0;top:2px;width:38px;height:38px;border-radius:11px;display:flex;align-items:center;',
    '  justify-content:center;font-size:15px;font-weight:800;border:1px solid var(--gold-line);background:var(--panel-2)}',
    '.ix-card{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);padding:12px 15px}',
    '.ix-card .t{font-size:14px;font-weight:800;line-height:1.35}',
    '.ix-card .d{font-size:12.5px;color:var(--text-2);font-weight:600;line-height:1.6;margin-top:5px}',
    '.ix-kind{display:inline-block;font-size:9.5px;text-transform:uppercase;letter-spacing:.07em;font-weight:800;',
    '  border-radius:999px;padding:2px 8px;margin-bottom:6px}',
    '.ix-k-person{background:rgba(79,124,217,.16);color:#7fa6ee}',
    '.ix-k-auto{background:rgba(63,185,80,.14);color:#58c468}',
    '.ix-k-check{background:rgba(233,169,60,.16);color:var(--gold-a)}',
    '.ix-k-stop{background:rgba(240,96,90,.16);color:#f0605a}',
    '.ix-k-start{background:rgba(255,255,255,.08);color:var(--text-2)}',
    '.ix-step.person .ix-num{color:#7fa6ee}.ix-step.auto .ix-num{color:#58c468}',
    '.ix-step.check .ix-num{color:var(--gold-a)}.ix-step.stop .ix-num{color:#f0605a}',
    '.ix-outs{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px}',
    '.ix-out{font-size:11.5px;font-weight:700;border:1px solid var(--gold-line);border-radius:8px;padding:5px 10px;color:var(--text-2)}',
    '.ix-out b{color:var(--text);margin-right:5px}',
    '.ix-key{display:flex;gap:14px;flex-wrap:wrap;font-size:11px;font-weight:700;color:var(--text-3);margin:0 0 14px}',
    '.ix-key i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}',

    /* ---- the bullet points ---- */
    '.ix-bl{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);padding:14px 16px;margin-bottom:12px}',
    '.ix-bl h3{font-size:13.5px;font-weight:800;margin:0 0 8px;color:var(--gold-a)}',
    '.ix-bl ul{margin:0;padding-left:18px}',
    '.ix-bl li{font-size:12.5px;color:var(--text-2);font-weight:600;line-height:1.7;margin:5px 0}',
    '.ix-bl li b{color:var(--text)}',
    '.ix-two{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}',
    '@media(max-width:900px){.ix-two{grid-template-columns:1fr}}',
    '.ix-note{border:1px solid var(--gold-line);border-left:3px solid var(--gold-b);border-radius:10px;background:var(--panel-2);',
    '  padding:11px 14px;font-size:12.5px;color:var(--text-2);font-weight:600;line-height:1.65;margin:12px 0}'
  ].join(''));

  /* ------------------------------------------------------------------ the content
     Every entry: what the page is, who opens it, where its numbers come from, the flow a person
     and the system walk through, and the same thing as bullets. `checked` is the day the entry was
     last read against the code — move it when you change the entry. */
  var SECTIONS = [

    { key: 'home', label: 'Home', checked: '21 Dec 2026',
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

    { key: 'clock', label: 'The clock behind everything', checked: '21 Dec 2026',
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

  /* ------------------------------------------------------------------ drawing */
  function ixEsc(s) { return esc(String(s == null ? '' : s)); }

  function ixFlow(sec) {
    var h = '<div class="ix-key">' +
      '<span><i style="background:#7fa6ee"></i>somebody does it</span>' +
      '<span><i style="background:#58c468"></i>the system does it</span>' +
      '<span><i style="background:var(--gold-a)"></i>a question</span>' +
      '<span><i style="background:#f0605a"></i>a line nothing crosses</span></div><div class="ix-flow">';
    var KIND = { person: 'somebody does it', auto: 'the system does it', check: 'a question', stop: 'a rule nothing crosses', start: 'it starts here' };
    for (var i = 0; i < sec.flow.length; i++) {
      var s = sec.flow[i], k = s.k || 'auto';
      h += '<div class="ix-step ' + k + '"><div class="ix-num">' + (i + 1) + '</div><div class="ix-card">' +
        '<span class="ix-kind ix-k-' + k + '">' + ixEsc(KIND[k] || k) + '</span>' +
        '<div class="t">' + s.t + '</div>' +
        (s.d ? '<div class="d">' + s.d + '</div>' : '');
      if (s.outs && s.outs.length) {
        h += '<div class="ix-outs">';
        for (var j = 0; j < s.outs.length; j++) {
          h += '<div class="ix-out"><b>' + s.outs[j].a + '</b>\u2192 ' + s.outs[j].b + '</div>';
        }
        h += '</div>';
      }
      h += '</div></div>';
    }
    return h + '</div>';
  }

  function ixBullets(sec) {
    var h = '';
    for (var i = 0; i < sec.bullets.length; i++) {
      var b = sec.bullets[i];
      h += '<div class="ix-bl"><h3>' + b.h + '</h3><ul>';
      for (var j = 0; j < b.items.length; j++) { h += '<li>' + b.items[j] + '</li>'; }
      h += '</ul></div>';
    }
    return h;
  }

  function ixOf(key) {
    for (var i = 0; i < SECTIONS.length; i++) { if (SECTIONS[i].key === key) { return SECTIONS[i]; } }
    return null;
  }

  function ixPaint() {
    var host = document.getElementById('ixBody');
    if (!host) { return; }
    if (!IX.sec || !IX.mode) {
      host.innerHTML = '<div class="ix-empty">Press a page above, then press <b>Workflow</b>, <b>Bullet points</b> or <b>Both</b> to read its rules.</div>';
      return;
    }
    var sec = ixOf(IX.sec);
    if (!sec) { host.innerHTML = '<div class="ix-empty">That page has no entry yet.</div>'; return; }
    var head = '<div class="ix-head"><h2>' + ixEsc(sec.label) + '</h2>' +
      '<div class="ix-what">' + sec.what + '</div>' +
      '<div class="ix-meta"><span>Who opens it: <b>' + sec.who + '</b></span>' +
      '<span>Where its figures come from: <b>' + sec.source + '</b></span>' +
      '<span>Last checked against the system: <b>' + ixEsc(sec.checked) + '</b></span></div></div>';
    var body;
    if (IX.mode === 'flow') { body = ixFlow(sec); }
    else if (IX.mode === 'bullets') { body = ixBullets(sec); }
    else { body = '<div class="ix-two"><div>' + ixFlow(sec) + '</div><div>' + ixBullets(sec) + '</div></div>'; }
    host.innerHTML = head + body;
  }

  function ixBind() {
    var i, b = document.querySelectorAll('#ixPages .ix-box');
    for (i = 0; i < b.length; i++) {
      b[i].onclick = function () {
        IX.sec = (IX.sec === this.getAttribute('data-k')) ? '' : this.getAttribute('data-k');
        ixMark(); ixPaint();
      };
    }
    var m = document.querySelectorAll('#ixModes .ix-box');
    for (i = 0; i < m.length; i++) {
      m[i].onclick = function () {
        IX.mode = (IX.mode === this.getAttribute('data-m')) ? '' : this.getAttribute('data-m');
        ixMark(); ixPaint();
      };
    }
  }

  function ixMark() {
    var i, b = document.querySelectorAll('#ixPages .ix-box');
    for (i = 0; i < b.length; i++) { b[i].className = 'ix-box' + (b[i].getAttribute('data-k') === IX.sec ? ' on' : ''); }
    var m = document.querySelectorAll('#ixModes .ix-box');
    for (i = 0; i < m.length; i++) { m[i].className = 'ix-box' + (m[i].getAttribute('data-m') === IX.mode ? ' on' : ''); }
  }

  VIEWS.instructions = {
    label: 'All instructions',
    order: 49,
    roles: IX_ROLES,
    icon: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M9 7.5h7M9 11h7M9 14.5h4"/>',
    render: function () {
      var i, h = '<div class="ix-wrap"><div class="hgroup enter d1"><h1>All <span class="goldtext">instructions</span></h1>' +
        '<span class="sub">every rule and regulation that plays behind each page \u2014 as a workflow, or as bullet points</span></div>';
      h += '<div class="enter d1"><div class="ix-lab">The page</div><div class="ix-boxes" id="ixPages">';
      for (i = 0; i < SECTIONS.length; i++) {
        h += '<button class="ix-box" data-k="' + SECTIONS[i].key + '">' + ixEsc(SECTIONS[i].label) + '</button>';
      }
      h += '</div><div class="ix-lab">How to read it</div><div class="ix-boxes" id="ixModes">' +
        '<button class="ix-box" data-m="flow">Workflow</button>' +
        '<button class="ix-box" data-m="bullets">Bullet points</button>' +
        '<button class="ix-box" data-m="both">Both</button>' +
        '</div></div>';
      h += '<div id="ixBody" class="enter d2"></div>';
      h += '<div class="ix-note enter d3"><b>Kept up to date by law, not by memory.</b> Every entry carries the day it was ' +
        'last read against the running system. The repository\u2019s own standing rules say that when a rule, a timing, a ' +
        'threshold or a page changes, the matching entry here changes in the same commit \u2014 a rule that runs and is not ' +
        'written here is a rule nobody can follow.</div>';
      return h + '</div>';
    },
    init: function () { ixBind(); ixMark(); ixPaint(); }
  };

})();

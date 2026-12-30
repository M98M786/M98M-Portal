/* aedoor.js — the order door from the owner's PC (29 Dec 2026): AliExpress orders by hand without a browser.
   node scripts/aedoor.js newkey          makes the key in the user's own folder (never in this repo) and prints only its SHA-256
   node scripts/aedoor.js hash            prints the SHA-256 again: Management hands it to the Engine once (aeDoorKeySet {hash})
   node scripts/aedoor.js call '<json>'   one call, e.g. '{"do":"plan","order_id":"12-34567-89012","car":"…","car_tag":true}'
   node scripts/aedoor.js batch [--place] <eBay order> ...   many orders, six to a call, each with its own car from the pool; plans only
                                                             unless --place is said. Unpaid either way: the owner pays
   node scripts/aedoor.js shadow [--days 2] [--account <name>] [--place]
                                                             the day's work in one go: lists the orders the books call unbought, plans each
                                                             (six to a call) and prints one line an order: ready with its total, or why not.
                                                             ORDERS NOTHING unless --place is said; then each ready order is placed once, unpaid
   node scripts/aedoor.js teach <eBay order> <sku_id>        a person's word on an option: this listing and these buyer's words mean this
                                                             option, from now on. Orders nothing
   node scripts/aedoor.js audit <eBay order> ...             what was SENT for each placed order, read again beside eBay and AliExpress: the
                                                             option against the buyer's words, name, street, postcode, phone, town, city.
                                                             Run after every placing and before anything is paid. Reads only
   node scripts/aedoor.js recheck [--days 7] [--account <name>] [--all]
                                                             the bought orders of the last days that have no tracking, each beside what
                                                             AliExpress holds: leave (cancellation on eBay), again (AliExpress ended it),
                                                             late (paid, 3 days, no tracking), unread... A report: orders and cancels nothing.
                                                             Prints again, late and leave; --all prints every order
   node scripts/aedoor.js status [--all]                     the STANDING shadow: what the engine itself found at its rounds (every ten
                                                             minutes, six orders a round): ready with totals, options for the team, and
                                                             the reasons a person is needed. --all prints every order
   node scripts/aedoor.js book <eBay order> ...              after the customer's order is PAID: its AliExpress number and its cost into the
                                                             order's own row of the order book (empty cells only). Refuses an unpaid order
   node scripts/aedoor.js checks <eBay order> ...            which AliExpress number is the customer's, and whether it may be paid
   node scripts/aedoor.js fill <product> ...                 reads cars and keeps the right kind in the pool;  pool  shows it
   The key opens the Engine's aeDoor action and nothing else. The customer's address is not printed unless --full is given. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const ENGINE = process.env.M98M_ENGINE || 'https://m98m-engine.m98m786.workers.dev';
const FILE = process.env.M98M_AE_DOOR_KEY || path.join(os.homedir(), '.m98m', 'ae-door.key');
const hash = k => crypto.createHash('sha256').update('ae-door:' + k).digest('hex');
const key = () => { let k = ''; try { k = fs.readFileSync(FILE, 'utf8').trim(); } catch (e) { k = ''; } if (k.length < 40) { console.error('no key yet: run  node scripts/aedoor.js newkey'); process.exit(2); } return k; };
const quiet = v => JSON.parse(JSON.stringify(v, (k, x) => k === 'address' && x && typeof x === 'object' ? Object.keys(x).filter(f => x[f]).join(',') : x));
const send = async payload => {
  const r = await fetch(ENGINE, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'aeDoor', key: key(), payload }), signal: AbortSignal.timeout(300000) });
  return r.json().catch(() => ({ ok: false, error: 'no JSON, HTTP ' + r.status }));
};
/* a long list in the Engine's own portions, one call after the other; each answer is printed as it comes */
const portions = async (list, n, make) => { let bad = 0; for (let i = 0; i < list.length; i += n) { const j = await send(make(list.slice(i, i + n))); if (!j || !j.ok) bad++; console.log(JSON.stringify(quiet(j))); } process.exitCode = bad ? 1 : 0; };
(async () => {
  const [cmd, arg, flag] = process.argv.slice(2), rest = process.argv.slice(3).filter(x => !/^--/.test(x));
  if (cmd === 'batch') { if (!rest.length) { console.error('give eBay order numbers'); process.exit(2); } return portions(rest, 6, orders => ({ do: 'batch', orders, place: process.argv.includes('--place') })); }
  if (cmd === 'shadow') {
    const opt = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; }, place = process.argv.includes('--place');
    const t = await send({ do: 'todo', days: Number(opt('--days')) || 2, account: opt('--account') || '' });
    if (!t || !t.ok) { console.log(JSON.stringify(t)); process.exitCode = 1; return; }
    const list = t.data.orders.filter(o => ['new', 'planned', 'refused', 'ended'].indexOf(o.state) >= 0), sum = { ready: 0, placed: 0, check: 0, stopped: 0, other: 0, pounds: 0 };
    console.log('unbought in the books: ' + t.data.n + ', of them still open: ' + list.length + (place ? ' | PLACING, unpaid' : ' | shadow: nothing is ordered'));
    for (const o of t.data.orders.filter(x => list.indexOf(x) < 0)) console.log([o.order_id, o.account, 'already ' + o.state, o.ali.join(' ')].join(' | '));
    for (let i = 0; i < list.length; i += 6) {
      const part = list.slice(i, i + 6), j = await send({ do: 'batch', orders: part.map(o => o.order_id), place });
      if (!j || !j.ok) { console.log('portion failed: ' + JSON.stringify(j).slice(0, 300)); sum.other += part.length; continue; }
      /* AliExpress allows only so many calls a minute and then rests the app for some seconds. Nothing was ordered for those: wait,
         ask again for just them, three at a time, at most three times */
      const rest = r => r.state === 'error' && /ban|frequency|limit|resting/i.test(String(r.err || ''));
      for (let again = 0; again < 3 && j.data.orders.some(rest); again++) {
        await new Promise(ok => setTimeout(ok, 35000));
        const ids = j.data.orders.filter(rest).map(r => r.order_id);
        for (let k = 0; k < ids.length; k += 3) {
          const jj = await send({ do: 'batch', orders: ids.slice(k, k + 3), place });
          if (jj && jj.ok) for (const r of jj.data.orders) { const at = j.data.orders.findIndex(x => x.order_id === r.order_id); if (at >= 0) j.data.orders[at] = r; }
        }
      }
      for (const r of j.data.orders) {
        const p = r.plan || {}, total = p.sums ? p.sums.expect : null, good = r.state === 'planned' || r.state === 'placed';
        if (r.state === 'planned') sum.ready++; else if (r.state === 'placed') sum.placed++; else if (r.state === 'check') sum.check++; else if (r.state === 'stopped') sum.stopped++; else sum.other++;
        if (good && total) sum.pounds += total;
        console.log([r.order_id, p.account || '', p.tab ? p.tab + ' row ' + p.row : '', r.state === 'planned' ? 'READY' : r.state.toUpperCase(), total === null ? '' : '£' + total.toFixed(2), good ? (p.alone ? 'alone' : 'car ' + p.filler) : '', (p.opt || '') + (p.picked ? ' (' + p.picked + ')' : '') + (p.link_no > 1 ? ' (link ' + p.link_no + ')' : '') + (p.city_is_town ? ' (town as city)' : ''),
          (r.ali || []).join(' '), (r.stops || []).join('; ') || r.err || r.say || ''].join(' | '));
      }
    }
    console.log('ready ' + sum.ready + ', placed ' + sum.placed + ', option for the team ' + sum.check + ', needs a person ' + sum.stopped + ', other ' + sum.other + ' | customers\' orders together £' + sum.pounds.toFixed(2));
    return;
  }
  if (cmd === 'book') {
    const ids = process.argv.slice(3).filter(x => /^\d{2}-\d{5}-\d{5}$/.test(x)); let bad = 0;
    for (let i = 0; i < ids.length; i += 6) {
      const j = await send({ do: 'books', orders: ids.slice(i, i + 6) });
      if (!j || !j.ok) { console.log('portion failed: ' + JSON.stringify(j).slice(0, 300)); bad++; continue; }
      for (const o of j.data.orders) { if (o.err) bad++; console.log([o.order_id, o.err ? 'NOT WRITTEN' : o.written ? 'WRITTEN' : 'already there', o.err || (o.tab + ' row ' + o.row + ' | ' + o.ali + ' | £' + Number(o.cost).toFixed(2))].join(' | ')); }
    }
    process.exitCode = bad ? 1 : 0; return;
  }
  if (cmd === 'status') {
    const j = await send({ do: 'shadow_status' }); if (!j || !j.ok) { console.log(JSON.stringify(j)); process.exitCode = 1; return; }
    const d = j.data, c = d.count || {};
    console.log('shadow rounds: ' + (d.on ? 'ON' : 'OFF') + ' | placing by itself: ' + (d.live ? 'ON' : 'off') + ' | last round ' + d.at + ' (round ' + d.rounds + ') | open in the books ' + d.open + ', read so far ' + d.n);
    console.log('ready ' + (c.ready || 0) + ' (customers\' orders together £' + Number(d.pounds || 0).toFixed(2) + '), option for the team ' + (c.check || 0) + ', needs a person ' + (c.stopped || 0) + ', other ' + (c.error || 0));
    for (const k of Object.keys(d.reasons || {}).sort((x, y) => d.reasons[y] - d.reasons[x])) console.log('  ' + d.reasons[k] + ' x ' + k);
    for (const o of d.orders) if (process.argv.includes('--all') || o.state === 'ready') console.log([o.order_id, o.account, o.row, o.state.toUpperCase(), o.total === null ? '' : '£' + Number(o.total).toFixed(2), o.alone ? 'alone' : '', o.opt, o.why].join(' | '));
    return;
  }
  if (cmd === 'recheck') {
    const opt = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; }, all = process.argv.includes('--all'), count = {}, per = {};
    let skip = 0, n = 0, accounts = 0;
    for (let turn = 0; turn < 60; turn++) {
      let j = await send({ do: 'recheck', days: Number(opt('--days')) || 7, account: opt('--account') || '', max: 30, skip });
      if (!j || !j.ok) { await new Promise(ok => setTimeout(ok, 35000)); j = await send({ do: 'recheck', days: Number(opt('--days')) || 7, account: opt('--account') || '', max: 30, skip }); }
      if (!j || !j.ok) { console.log('portion failed: ' + JSON.stringify(j).slice(0, 300)); process.exitCode = 1; break; }
      accounts = j.data.accounts;
      for (const o of j.data.orders) {
        n++; count[o.verdict] = (count[o.verdict] || 0) + 1; (per[o.account] = per[o.account] || {})[o.verdict] = (per[o.account][o.verdict] || 0) + 1;
        if (all || ['again', 'late', 'leave'].indexOf(o.verdict) >= 0) console.log([o.order_id, o.account, o.day, o.days + ' d', o.verdict.toUpperCase(), o.ali, o.status, o.why].join(' | '));
      }
      if (!j.data.more) break;
      skip += j.data.orders.length; await new Promise(ok => setTimeout(ok, 3000));
    }
    console.log('bought, no tracking: ' + n + ' | ' + Object.keys(count).sort().map(k => k + ' ' + count[k]).join(', ') + ' | AliExpress accounts connected: ' + accounts);
    for (const a of Object.keys(per).sort()) console.log('  ' + a + ': ' + Object.keys(per[a]).sort().map(k => k + ' ' + per[a][k]).join(', '));
    return;
  }
  if (cmd === 'audit') {
    const ids = process.argv.slice(3).filter(x => /^\d{2}-\d{5}-\d{5}$/.test(x)); let bad = 0;
    for (let i = 0; i < ids.length; i += 6) {
      const j = await send({ do: 'audit', orders: ids.slice(i, i + 6) });
      if (!j || !j.ok) { console.log('portion failed: ' + JSON.stringify(j).slice(0, 300)); bad++; continue; }
      for (const o of j.data.orders) {
        if (o.err) { console.log(o.order_id + ' | NOT READ | ' + o.err); bad++; continue; }
        if (!o.ok) bad++;
        console.log([o.order_id, o.ok ? 'OK' : 'WRONG', 'eBay: ' + (o.option.ebay || '(no choice)'), 'ordered: ' + (o.option.ordered || '(one option)') + ' (' + o.option.rule + ')', o.address.city + ', ' + o.address.nation + ', ' + o.address.area + (o.address.city_ok === false ? ' (CITY NOT ON THE LIST)' : ''), o.ali.status, (o.wrong || []).join('; ')].join(' | '));
      }
    }
    console.log(ids.length + ' looked at, ' + bad + ' not in order'); process.exitCode = bad ? 1 : 0; return;
  }
  if (cmd === 'teach') { const j = await send({ do: 'teach', order_id: arg, sku_id: flag }); console.log(JSON.stringify(quiet(j))); process.exitCode = j && j.ok ? 0 : 1; return; }
  if (cmd === 'checks') { if (!rest.length) { console.error('give eBay order numbers'); process.exit(2); } return portions(rest, 12, orders => ({ do: 'checks', orders })); }
  if (cmd === 'fill') { if (!rest.length) { console.error('give AliExpress links or product numbers'); process.exit(2); } return portions(rest, 8, products => ({ do: 'fill_add', products })); }
  if (cmd === 'pool') { const j = await send({ do: 'fill_list' }); console.log(JSON.stringify(j)); process.exitCode = j && j.ok ? 0 : 1; return; }
  if (cmd === 'newkey') {
    if (fs.existsSync(FILE) && arg !== '--force') { console.error('a key exists already (' + FILE + '): add --force to replace it, then hand the new SHA-256 to the Engine'); process.exit(2); }
    fs.mkdirSync(path.dirname(FILE), { recursive: true }); const k = crypto.randomBytes(32).toString('hex'); fs.writeFileSync(FILE, k + '\n', { mode: 0o600 });
    console.log(hash(k)); return;
  }
  if (cmd === 'hash') { console.log(hash(key())); return; }
  if (cmd === 'call') {
    let payload; try { payload = JSON.parse(arg || ''); } catch (e) { console.error('the second word has to be JSON'); process.exit(2); }
    const j = await send(payload);
    console.log(JSON.stringify(flag === '--full' ? j : quiet(j))); process.exitCode = j && j.ok ? 0 : 1; return;
  }
  console.error('use: newkey | hash | call \'<json>\' [--full] | batch [--place] <orders> | shadow [--days n] [--account a] [--place] | status [--all] | book <orders> | audit <orders> | recheck [--days n] [--account a] [--all] | teach <order> <sku_id> | checks <orders> | fill <products> | pool'); process.exit(2);
})().catch(e => { console.error(String((e && e.message) || e)); process.exit(1); });

/* aedoor.js — the order door from the owner's PC (29 Dec 2026): AliExpress orders by hand without a browser.
   node scripts/aedoor.js newkey          makes the key in the user's own folder (never in this repo) and prints only its SHA-256
   node scripts/aedoor.js hash            prints the SHA-256 again: Management hands it to the Engine once (aeDoorKeySet {hash})
   node scripts/aedoor.js call '<json>'   one call, e.g. '{"do":"plan","order_id":"12-34567-89012","car":"…","car_tag":true}'
   node scripts/aedoor.js batch [--place] <eBay order> ...   many orders, six to a call, each with its own car from the pool; plans only
                                                             unless --place is said. Unpaid either way: the owner pays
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
  console.error('use: newkey | hash | call \'<json>\' [--full] | batch [--place] <orders> | checks <orders> | fill <products> | pool'); process.exit(2);
})().catch(e => { console.error(String((e && e.message) || e)); process.exit(1); });

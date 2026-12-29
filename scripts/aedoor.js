/* aedoor.js — the order door from the owner's PC (29 Dec 2026): AliExpress orders by hand without a browser.
   node scripts/aedoor.js newkey          makes the key in the user's own folder (never in this repo) and prints only its SHA-256
   node scripts/aedoor.js hash            prints the SHA-256 again: Management hands it to the Engine once (aeDoorKeySet {hash})
   node scripts/aedoor.js call '<json>'   one call, e.g. '{"do":"plan","order_id":"12-34567-89012","car":"…","car_tag":true}'
   The key opens the Engine's aeDoor action and nothing else. The customer's address is not printed unless --full is given. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const ENGINE = process.env.M98M_ENGINE || 'https://m98m-engine.m98m786.workers.dev';
const FILE = process.env.M98M_AE_DOOR_KEY || path.join(os.homedir(), '.m98m', 'ae-door.key');
const hash = k => crypto.createHash('sha256').update('ae-door:' + k).digest('hex');
const key = () => { let k = ''; try { k = fs.readFileSync(FILE, 'utf8').trim(); } catch (e) { k = ''; } if (k.length < 40) { console.error('no key yet: run  node scripts/aedoor.js newkey'); process.exit(2); } return k; };
const quiet = v => JSON.parse(JSON.stringify(v, (k, x) => k === 'address' && x && typeof x === 'object' ? Object.keys(x).filter(f => x[f]).join(',') : x));
(async () => {
  const [cmd, arg, flag] = process.argv.slice(2);
  if (cmd === 'newkey') {
    if (fs.existsSync(FILE) && arg !== '--force') { console.error('a key exists already (' + FILE + '): add --force to replace it, then hand the new SHA-256 to the Engine'); process.exit(2); }
    fs.mkdirSync(path.dirname(FILE), { recursive: true }); const k = crypto.randomBytes(32).toString('hex'); fs.writeFileSync(FILE, k + '\n', { mode: 0o600 });
    console.log(hash(k)); return;
  }
  if (cmd === 'hash') { console.log(hash(key())); return; }
  if (cmd === 'call') {
    let payload; try { payload = JSON.parse(arg || ''); } catch (e) { console.error('the second word has to be JSON'); process.exit(2); }
    const r = await fetch(ENGINE, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'aeDoor', key: key(), payload }), signal: AbortSignal.timeout(60000) });
    const j = await r.json().catch(() => ({ ok: false, error: 'no JSON, HTTP ' + r.status }));
    console.log(JSON.stringify(flag === '--full' ? j : quiet(j))); process.exit(j && j.ok ? 0 : 1);
  }
  console.error('use: newkey | hash | call \'<json>\' [--full]'); process.exit(2);
})().catch(e => { console.error(String((e && e.message) || e)); process.exit(1); });

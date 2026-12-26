/* unfilled-test.js — a reply with an unfilled blank is never sent (26 Dec 2026). `node scripts/unfilled-test.js` from the repo root.
   1. what counts as a blank (UNFILLED-PURE block of engine/worker.js);
   2. every route a person sends a reply by asks csUnfilled before it reaches eBay. */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'engine', 'worker.js'), 'utf8').replace(/\r\n/g, '\n');
const i = src.indexOf('/* UNFILLED-PURE-BEGIN'), j = src.indexOf('/* UNFILLED-PURE-END */');
const f = new Function(src.slice(i, j) + '\nreturn csUnfilled;')();
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) fails.push(m); };
for (const t of ['I can offer you £[Amount] back', 'Thank you. [Answer from the order record for Armor Case, Color: Orange]', 'Your parcel {tracking} is late', 'Dear [BUYER NAME],',
  'cut off [Answer from the order record for Armor', '[Answer from\nthe next line', 'ok [1] then [amount]', 'arrives [DATE]'])
  ok(f(t, ''), 'should be refused: ' + t);
for (const t of ['', 'Thank you for your message.', 'Tracking [JJD0002235404724834] with InPost', 'Royal Mail [QP294140225GB]', 'see [1] and [...]', 'a list (black, M)', 'arr[0]', '{ }'])
  ok(!f(t, ''), 'should pass: ' + t);
ok(!f('Your Travel Adapter [UK Plug] has left', 'Travel Adapter [UK Plug] 65W'), 'a bracket of the item title passes');
ok(f('Your Travel Adapter [UK Plug] costs [Amount]', 'Travel Adapter [UK Plug] 65W') === '[Amount]', 'the blank beside it does not');
const body = (name) => { const a = src.indexOf('\n  ' + name + ': {'); return src.slice(a, src.indexOf('\n  },\n', a)); };
for (const [name, send] of [['csShadowExecute', 'ebayAccessToken('], ['csReply', 'ebayAccessToken('], ['trackingNotifySend', 'ebayAccessToken(']]) {
  const b = body(name), g = b.indexOf('csUnfilled('), s = b.indexOf(send);
  ok(g > 0 && s > 0 && g < s, name + ' asks before it reaches eBay');
}
const d = body('csShadowDecide'), a = d.indexOf("d === 'approve'"), g = d.indexOf('csUnfilled(');
ok(a > 0 && g > a && g < d.indexOf('INSERT INTO cs_shadow_policy'), 'Approve refuses before anything is saved');
console.log((fails.length ? 'FAIL ' : 'PASS ') + (n - fails.length) + '/' + n); fails.forEach(x => console.log('  ' + x)); process.exit(fails.length ? 1 : 0);

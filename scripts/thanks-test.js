/* thanks-test.js — the strict thank-you rule (26 Dec 2026), held by a test. `node scripts/thanks-test.js` from the repo root.
   1. the words and the conversation rules (THANKS-PURE block of engine/worker.js);
   2. the runner csAutoClosers against a fake database: in test mode it must never reach the code that sends or writes a card. */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'engine', 'worker.js'), 'utf8').replace(/\r\n/g, '\n');
const i = src.indexOf('/* THANKS-PURE-BEGIN'), j = src.indexOf('/* THANKS-PURE-END */');
const r0 = src.indexOf('async function csAutoClosers('), r1 = src.indexOf('\n}\n', r0) + 3;
const T = new Function(src.slice(i, j) + '\nreturn { csPureCourtesy, csThanksVerdict, CS_AUTO_CLOSER_TEXT };')();
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) fails.push(m); };
for (const t of ['Thank you', 'Thanks 👍', 'Ok thank you', 'No problem, thank you', 'Merry Christmas to you too', 'Received today, thank you so much', "That’s great, thanks"])
  ok(T.csPureCourtesy(t), 'should be a courtesy: ' + t);
for (const t of ['', 'Hi', 'Hello', 'Ok', 'No', '👍', '😡', 'Thanks 😡', 'No thank you', 'Thanks for nothing', 'Thank you?', 'Thanks, when will it come', 'did not get case thank you', 'Thank you need it before new year',
  'You said this 2 days ago, im putting in an official complaint', 'refund please thanks', 'Thank you спасибо нет', 'thanks but broken', 'Still waiting thank you', 'Received', 'Thank you '.repeat(20)])
  ok(!T.csPureCourtesy(t), 'should be a person\'s: ' + t);
const m = (dir, at, body) => ({ dir, at, body }), AT = '2026-12-20T10:00:00.000Z';
const v = (hist, x) => T.csThanksVerdict(Object.assign({ msg: 'Thank you', hist: hist.concat([m('in', AT, 'Thank you')]), at: AT, others: [], open_case: false, pictures: 0, channel: 'member' }, x || {})).v;
const D = '2026-12-19T10:00:00.000Z', C = '2026-12-18T10:00:00.000Z';
ok(v([]) === 'send', 'nothing before it');
ok(v([m('out', D, 'Your package has been shipped !\nThank you for your order')]) === 'send', 'after our shipped notice');
ok(v([m('out', D, "You're very welcome, and thank you for your purchase.")]) === 'quiet', 'no thank-you ping-pong');
ok(v([m('out', D, 'Thank you so much for your patience, your refund is on its way')]) === 'person', 'a person\'s reply is not an automatic line');
ok(v([m('out', D, 'I have arranged a replacement for you')]) === 'person', 'a running conversation');
ok(v([m('in', D, 'It does not work')]) === 'person', 'an unanswered complaint');
ok(v([m('in', C, 'I am waiting for my replacement'), m('out', D, "You're very welcome.")]) === 'person', 'a problem earlier in the conversation');
ok(v([], { others: ['Where is my order'] }) === 'person', 'a problem on another item');
ok(v([], { open_case: true }) === 'person', 'an open eBay case');
ok(v([], { unseen: 1 }) === 'person', 'an earlier message we do not hold');
ok(v([], { msg: 'Your welcome' }) === 'quiet', 'the buyer answering our thanks');
ok(v([], { pictures: 1 }) === 'person', 'a picture');
ok(T.CS_AUTO_CLOSER_TEXT === "You're very welcome.", 'the one fixed sentence');

/* the runner against a fake database */
async function run(flag, opts, over, seenBefore) {
  const writes = [], sent = [], store = {};
  const now = Date.now(), at = new Date(now + 60000).toISOString();
  const row = Object.assign({ case_key: 'a|b|1|' + at, account: 'a', account_name: 'A', buyer: 'b', item_id: '1', item_title: 't', at, nature: 'ACK', nature_set: '', action: 'CLOSER', words: 'Thank you', buyer_msg: 'Thank you',
    draft: 'I will refund you', history_json: JSON.stringify([m('in', at, 'Thank you')]), team_json: 'null', replied_at: '', reply_to_id: '9', channel: 'member', media_json: '[]', sent_at: '', decision: '', done: 0, sent_detail: '', pushed_at: 'x' }, over || {});
  const env = { DB: { prepare(sql) { let b = []; const st = { bind(...x) { b = x; return st; },
    async all() { return { results: /FROM cs_shadow_cases/.test(sql) ? [row] : /FROM buyer_messages/.test(sql) ? (seenBefore ? [{ received_at: new Date(now - 864e5).toISOString() }] : []) : [] }; },
    async first() { return /FROM cs_shadow_cases/.test(sql) ? row : /portal_config/.test(sql) ? (store[b[0]] ? { value: store[b[0]] } : null) : null; },
    async run() { writes.push(sql); if (/portal_config/.test(sql) && b.length === 2) store[b[0]] = b[1]; return { meta: { changes: 1 } }; } }; return st; } } };
  const f = new Function('ensureCsShadowSchema', 'tfFlag', 'ttUkYmd', 'csShadowAccountName', 'csShadowSendMember', 'csShadowCaseHold', src.slice(i, j) + src.slice(r0, r1) + '\nreturn csAutoClosers;')(
    async () => {}, async (e, k) => (k === 'cs_auto_closer' ? flag : 'on'), () => '2026-01-01', async () => 'A', async (e, a, c, text) => { sent.push(text); return { ok: true, detail: 'x' }; }, async () => {});
  const out = await f(env, opts || {}); const again = flag === 'test' ? await f(env, opts || {}) : null;
  return { out, again, sent, cards: writes.filter(w => /UPDATE cs_shadow_cases|INSERT INTO cs_shadow_cases/.test(w)).length, store };
}
(async () => {
  let r = await run('off'); ok(r.out.off && !r.sent.length && !r.cards, 'off does nothing');
  r = await run('test', { account: 'a' });
  ok(!r.sent.length && !r.cards, 'TEST MODE TOUCHED A BUYER OR A CARD'); ok(r.out.would_send === 1 && r.out.sent === 0, 'test counts what it would send');
  ok(r.again.looked === 0 && JSON.parse(r.store['cs_thanks_test:a']).rows.length === 1, 'each message is recorded once');
  r = await run('test', { account: 'a' }, { done: 1 }); ok(!r.sent.length && !r.cards && r.out.closed_quiet === 1, 'a message the team handled is recorded, not counted as a send');
  r = await run('on', { dry_run: true }); ok(!r.sent.length && !r.cards && r.out.would_send === 1, 'a dry run sends nothing');
  r = await run('on'); ok(r.sent.length === 1 && r.sent[0] === "You're very welcome." && r.out.sent === 1, 'on sends the fixed sentence, never the draft');
  r = await run('on', {}, { words: 'it broke', buyer_msg: 'it broke' }); ok(!r.sent.length && !r.cards, 'on leaves a complaint to a person');
  r = await run('on', {}, {}, true); ok(!r.sent.length && !r.cards, 'on holds a buyer whose earlier message is not stored');
  console.log(fails.length ? 'FAIL ' + fails.length + '/' + n + '\n' + fails.join('\n') : 'PASS ' + n + '/' + n);
  process.exit(fails.length ? 1 : 0);
})();

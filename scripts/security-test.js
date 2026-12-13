/* security-test.js — the engine's authentication guards, held by a test (Phase 1, 13 Dec 2026).
   `node scripts/security-test.js` from the repo root. It lifts the SECURITY-PURE block out of
   engine/worker.js and asserts what the three Phase 1 fixes promise:
     1. only OUR Google OAuth client's tokens are ever accepted (audOk),
     2. one address that keeps failing buys a lock — and the office never can (throttle*),
   Plan: docs/superpowers/plans/2026-12-13-security-phase1.md
   NAMED ON PURPOSE: the throttle counts in isolate memory because a per-failure durable write is
   what blew the Cloudflare bill in October. If you make it write per failure, this test is where
   you explain why. */
'use strict';
const fs = require('fs');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'engine', 'worker.js'), 'utf8');
const cut = (a, b) => {
  const i = src.indexOf(a), j = src.indexOf(b);
  if (i < 0 || j < 0) { console.log('FAIL: markers not found — the SECURITY-PURE block is missing'); process.exit(1); }
  return src.slice(i + a.length, j);
};
const pure = cut('/* SECURITY-PURE-BEGIN */', '/* SECURITY-PURE-END */');

/* The block is lifted, not imported: engine/worker.js is a Worker module full of bindings Node
   has never heard of, so the only honest way to unit-test its pure parts is to cut them out and
   hand them back by name. `new Function` (not eval) because a strict-mode eval keeps its own
   bindings to itself. */
const NAMES = ['GOOGLE_AUD', 'audOk', 'ipKey', 'officeExempt', 'throttleNote', 'throttleLocked', 'sqlNow', 'sessionNeedsTouch'];
const PURE = new Function(pure + '\nreturn {' + NAMES.join(', ') + '};')();
for (const n of NAMES) if (PURE[n] === undefined) { console.log('FAIL: the pure block does not define ' + n); process.exit(1); }
const { GOOGLE_AUD, audOk, ipKey, officeExempt, throttleNote, throttleLocked, sqlNow, sessionNeedsTouch } = PURE;

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };

/* ---- 1. token audience: our client only ------------------------------------ */
const REAL = '1054155928251-ehfifr8bgd8bfaqa28uqm3bs225pkikr.apps.googleusercontent.com';
ok(audOk(REAL), 'the real client id was refused');
ok(!audOk('999-attacker.apps.googleusercontent.com'), 'a foreign client id was accepted');
ok(!audOk(undefined), 'a token with no aud was accepted');
ok(!audOk(''), 'an empty aud was accepted');
ok(!audOk(null), 'a null aud was accepted');

/* ---- 2. per-IP throttle ---------------------------------------------------- */
/* 20 failures in 10 minutes buys a 15-minute lock. */
const S = new Map();
for (let i = 0; i < 19; i++) throttleNote(S, '1.2.3.4', 1000);
ok(!throttleLocked(S, '1.2.3.4', 1000), 'locked before the 20th failure');
const r20 = throttleNote(S, '1.2.3.4', 1000);
ok(r20.locked && r20.justLocked, 'the 20th failure did not lock');
ok(throttleLocked(S, '1.2.3.4', 1000 + 14 * 60000), 'the lock expired before 15 minutes');
ok(!throttleLocked(S, '1.2.3.4', 1000 + 16 * 60000), 'the lock outlived 15 minutes');
ok(!throttleNote(S, '1.2.3.4', 1000 + 16 * 60000).justLocked, 'justLocked fired a second time for one lock');

/* A SLOW stream must not be handed a fresh 20 by crossing a boundary. A fixed 10-minute bucket
   would reset this to 1; a rolling window keeps the 18 failures that are still inside it. */
const B = new Map();
for (let i = 0; i < 19; i++) throttleNote(B, '5.6.7.8', i * 30000);    // t = 0 .. 540000 (9 min)
const after = throttleNote(B, '5.6.7.8', 630000);                      // 10.5 min in
ok(after.count >= 18, 'crossing the window boundary reset the count — a fresh 20 was granted (count=' + after.count + ')');
throttleNote(B, '5.6.7.8', 640000);
ok(throttleNote(B, '5.6.7.8', 650000).locked, 'twenty failures inside the rolling window did not lock');

/* An address we cannot see shares no bucket with anyone: a direct workers.dev call can arrive
   with no cf-connecting-ip, and one shared bucket would lock every anonymous caller at once. */
ok(ipKey('') === '' && ipKey(undefined) === '' && ipKey(null) === '', 'an absent IP was given a bucket');
ok(ipKey(' 9.9.9.9 ') === '9.9.9.9', 'ipKey did not trim');
const N = new Map();
for (let i = 0; i < 40; i++) throttleNote(N, ipKey(''), 1000);
ok(!throttleLocked(N, ipKey(''), 1000), 'anonymous callers were locked as one');

/* The office is NEVER locked — exactly the rule officeGate uses (exact match, or an entry
   ending in '.' or ':' matching by prefix). */
ok(officeExempt('203.0.113.9', '203.0.113.9'), 'an exact office IP was not exempt');
ok(officeExempt('198.51.100.2, 203.0.113.9', '203.0.113.9'), 'a listed office IP was not exempt');
ok(officeExempt('203.0.113.', '203.0.113.44'), 'an office prefix was not exempt');
ok(officeExempt('2001:db8:', '2001:db8::5'), 'an IPv6 office prefix was not exempt');
ok(!officeExempt('', '203.0.113.9'), 'an empty OFFICE_IP exempted everyone');
ok(!officeExempt('203.0.113.9', '198.51.100.7'), 'a stranger was treated as office');
ok(!officeExempt('203.0.113.9', ''), 'an absent IP was treated as office');
ok(!officeExempt('203.0.113', '203.0.113.44'), 'an entry with no trailing dot matched by prefix anyway');

/* ---- 3. sign-out means sign-out ------------------------------------------- */
/* The memo used to double as the throttle on the sliding 7-day renewal, which is why it was five
   minutes long and why a killed session stayed usable for five minutes. The renewal now rides on
   last_seen instead, so the memo can be short AND the write happens hourly rather than 5-minutely. */
const T0 = Date.parse('2026-12-13T06:00:00Z');
const ago = (ms) => sqlNow(T0 - ms);
ok(sessionNeedsTouch('', T0), 'a session never seen was not renewed');
ok(sessionNeedsTouch(null, T0), 'a null last_seen was not renewed');
ok(sessionNeedsTouch(undefined, T0), 'a missing last_seen was not renewed');
ok(sessionNeedsTouch(ago(2 * 3600000), T0), 'a two-hour-old session was not renewed');
ok(!sessionNeedsTouch(ago(5 * 60000), T0), 'a session seen five minutes ago was renewed anyway (the 5-minute write is back)');
ok(!sessionNeedsTouch(ago(59 * 60000), T0), 'a session seen 59 minutes ago was renewed early');
ok(sessionNeedsTouch(ago(61 * 60000), T0), 'a session seen 61 minutes ago was not renewed');
ok(!sessionNeedsTouch(sqlNow(T0 + 86400000), T0), 'a last_seen in the future triggered a write');
ok(sqlNow(T0) === '2026-12-13 06:00:00', 'sqlNow does not match SQLite datetime() shape: ' + sqlNow(T0));

console.log(fails.length ? 'FAIL (' + fails.length + ')\n' + fails.join('\n') : 'ALL PASS');
process.exit(fails.length ? 1 : 0);

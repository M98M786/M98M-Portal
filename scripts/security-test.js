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
const NAMES = ['GOOGLE_AUD', 'audOk', 'ipKey', 'officeExempt', 'throttleNote', 'throttleLocked', 'sqlNow', 'sessionNeedsTouch', 'authFailCountable', 'lockRefuses'];
const PURE = new Function(pure + '\nreturn {' + NAMES.join(', ') + '};')();
for (const n of NAMES) if (PURE[n] === undefined) { console.log('FAIL: the pure block does not define ' + n); process.exit(1); }
const { GOOGLE_AUD, audOk, ipKey, officeExempt, throttleNote, throttleLocked, sqlNow, sessionNeedsTouch, authFailCountable, lockRefuses } = PURE;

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

/* ---- 4. WHAT MAY EVER FEED THE LOCK (review findings C1, C2, I4) ----------
   The first cut of this throttle counted every AuthError. 97 of the 149 AuthError sites in this
   engine are ROLE refusals of someone we have already identified — a Lister opening a screen whose
   cached rail still lists a module they lost reads as 20 "failures" in seconds. And index.html
   records a single idle tab firing one auth failure a MINUTE for eight hours. Both of those would
   have locked the office out of its own portal. Only a guessable credential may ever count. */
const who = { email: 'staff@m98mltd.co.uk', role: 'Item Lister' };
ok(!authFailCountable({ session: 'a'.repeat(64) }, who), 'a role refusal of an identified person counted toward the lock');
ok(!authFailCountable({ idToken: 'x', key: 'y' }, who), 'any refusal of an identified person counted toward the lock');
/* a tab whose session simply lapsed is not a guesser: a 64-hex token cannot be guessed */
ok(!authFailCountable({ session: 'a'.repeat(64) }, null), 'a lapsed session counted — one idle tab would lock the office');
ok(!authFailCountable({ session: 'A'.repeat(64) }, null), 'an upper-case session token counted');
/* a guessable credential, from someone we could not identify, is exactly what the lock is for */
ok(authFailCountable({ key: 'wrong-sync-key' }, null), 'a wrong shared key did NOT count');
ok(authFailCountable({ idToken: 'forged' }, null), 'a bad ID token did NOT count');
ok(authFailCountable({ session: 'a'.repeat(64), key: 'wrong' }, null), 'a key guess hidden behind a session token did NOT count');
ok(authFailCountable({}, null), 'a bare credential-less probe did NOT count');
ok(authFailCountable({ session: 'not-64-hex' }, null), 'a malformed session did NOT count');

/* ---- 5. the bound must not be a bypass (review finding I8) ---------------- */
const V = new Map();
for (let i = 0; i < 20; i++) throttleNote(V, '9.9.9.9', 1000);
ok(throttleLocked(V, '9.9.9.9', 1000), 'victim not locked to begin with');
for (let i = 0; i < 2500; i++) throttleNote(V, '10.0.' + ((i >> 8) & 255) + '.' + (i & 255), 1000);
ok(throttleLocked(V, '9.9.9.9', 1000), 'rotating 2500 addresses CLEARED an active lock — the bound is a bypass');

/* ---- 6. IPv6 is bucketed by /64, not /128 (review finding I9) ------------- */
ok(ipKey('2001:db8:1:2::1') === ipKey('2001:db8:1:2::9999'), 'two addresses in one /64 got separate buckets (2^64 free guesses)');
ok(ipKey('2001:db8:1:2::1') !== ipKey('2001:db8:1:3::1'), 'two different /64s share a bucket');
ok(ipKey('203.0.113.9') === '203.0.113.9', 'IPv4 keying changed');

/* ---- 7. the office stand-down (review finding I11) ------------------------
   OFFICE_GATE_OFF_UNTIL is 2027-01-31: officeGate returns early for EVERYONE right now, so staff
   legitimately sign in from home and tethering and OFFICE_IP exempts none of them. While we cannot
   say where the office is, a failed Google sign-in is not evidence of an attack. A wrong SHARED KEY
   always is — SYNC_KEY opens forty routes and no member of staff ever sends one. */
ok(!authFailCountable({ idToken: 'stale' }, null, true), 'a failed sign-in counted during a stand-down — a home-working staff member can lock themselves out');
ok(authFailCountable({ key: 'wrong-sync-key' }, null, true), 'a shared-key guess stopped counting during a stand-down — that is the one thing worth locking');
ok(authFailCountable({}, null, true), 'bare probing stopped counting during a stand-down');
ok(authFailCountable({ idToken: 'forged' }, null, false), 'a bad ID token stopped counting when the gate IS enforcing');
ok(!authFailCountable({ idToken: 'x' }, { email: 'a@b.c' }, true), 'an identified person counted during a stand-down');

/* ---- 8. the lock must RELEASE (review finding C1) -------------------------
   The first cut threw AuthError for a locked address. The throw landed in the request catch, was
   counted as one more failure, and so the lock re-armed off its own refusals: measured at two
   refused calls a minute, an address stayed locked indefinitely and belled management every 15
   minutes all night. The dispatch now ANSWERS a locked address, so its knocks are never counted.
   This loop is that wiring: skip (answer) while locked, count only otherwise. */
const L = new Map();
for (let i = 0; i < 20; i++) throttleNote(L, '7.7.7.7', 1000);
ok(throttleLocked(L, '7.7.7.7', 1000), 'the address was not locked to begin with');
for (let t = 2000; t < 901000; t += 1000) {
  if (throttleLocked(L, '7.7.7.7', t)) continue;          // answered by the dispatch, NOT counted
  throttleNote(L, '7.7.7.7', t);
}
ok(!throttleLocked(L, '7.7.7.7', 901000), 'the lock did not release on schedule');
/* and it must take 20 FRESH failures to lock again — not one, on top of a window still full of
   knocks taken during the lock. (A real attacker who does produce 20 fresh failures is re-locked,
   and should be; that is the control working, not the defect.) */
for (let i = 0; i < 19; i++) throttleNote(L, '7.7.7.7', 901000 + i);
ok(!throttleLocked(L, '7.7.7.7', 901500), 'it re-locked without 20 fresh failures — the knocks taken during the lock were counted');

/* ---- 9. a locked address never signs real people out (2 Jan 2027) ---------- */
ok(!lockRefuses({ session: 'a'.repeat(64) }), 'a session was refused unread at a locked address — everybody there is signed out');
ok(!lockRefuses({ idToken: 'aa.bb-c.d_d' }), 'a Google sign-in was refused unread at a locked address');
ok(lockRefuses({ key: 'x' }) && lockRefuses({ key: 'x', session: 'a'.repeat(64) }) && lockRefuses({ key: 'x', idToken: 'a.b.c' }), 'a key guess got past the lock');
ok(lockRefuses({}) && lockRefuses(null) && lockRefuses({ session: 'short' }) && lockRefuses({ idToken: 'junk' }), 'a bare probe got past the lock');
for (const k of ['tracking_fetch_key', 'supplier_reader_key', 'cs_shadow_key', 'sheet_tracking_key']) {
  ok(src.indexOf("keyFlag(env, '" + k + "')") > 0 && src.indexOf("const cfg = await tfFlag(env, '" + k + "'") < 0, k + ' is read through a helper that turns a database failure into a wrong key');
}

console.log(fails.length ? 'FAIL (' + fails.length + ')\n' + fails.join('\n') : 'ALL PASS');
process.exit(fails.length ? 1 : 0);

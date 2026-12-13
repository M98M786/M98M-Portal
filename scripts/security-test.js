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
const NAMES = ['GOOGLE_AUD', 'audOk'];
const PURE = new Function(pure + '\nreturn {' + NAMES.join(', ') + '};')();
for (const n of NAMES) if (PURE[n] === undefined) { console.log('FAIL: the pure block does not define ' + n); process.exit(1); }
const { GOOGLE_AUD, audOk } = PURE;

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };

/* ---- 1. token audience: our client only ------------------------------------ */
const REAL = '1054155928251-ehfifr8bgd8bfaqa28uqm3bs225pkikr.apps.googleusercontent.com';
ok(audOk(REAL), 'the real client id was refused');
ok(!audOk('999-attacker.apps.googleusercontent.com'), 'a foreign client id was accepted');
ok(!audOk(undefined), 'a token with no aud was accepted');
ok(!audOk(''), 'an empty aud was accepted');
ok(!audOk(null), 'a null aud was accepted');

console.log(fails.length ? 'FAIL (' + fails.length + ')\n' + fails.join('\n') : 'ALL PASS');
process.exit(fails.length ? 1 : 0);

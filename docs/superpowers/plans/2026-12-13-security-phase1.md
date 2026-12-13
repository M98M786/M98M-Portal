# M98M Security Hardening Phase 1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the engine's three authentication weaknesses — unchecked token audience, no brute-force cost, and a sign-out that lingers five minutes — in one deploy during the quiet window.

**Architecture:** Three surgical edits inside `engine/worker.js`: an audience comparison in `authorize()`, a per-IP failure throttle counted in isolate memory and recorded in a new `security_events` D1 table only when it locks, and a session memo retuned so revocation is fast while D1 writes fall. Throttle logic lives in a marked pure block so Node can test it without a Worker runtime.

**Tech Stack:** Cloudflare Workers (ES module), D1 (SQLite), Workers KV (`HOT`), Node 20 for tests, `scripts/deploy-engine.sh` for deploy.

**Spec:** `docs/superpowers/specs/2026-12-13-security-phase1-design.md`

## Global Constraints

- Sole permitted token audience: `1054155928251-ehfifr8bgd8bfaqa28uqm3bs225pkikr.apps.googleusercontent.com`
- Throttle: **20** failures per IP in a **10-minute** window → **15-minute** lock.
- IPs listed in `env.OFFICE_IP` are **never** locked, at any count.
- A failure writes **nothing** durable. Only a lockout writes, and exactly one row.
- Session memo TTL: **60000** ms. Sliding renewal writes only when `last_seen` is older than **1 hour**.
- A locked caller receives the ordinary `'auth'` error — never a distinct message.
- Work in the worktree at `origin/main`, branch `sec-phase1-13dec`. Never edit the shared checkout.
- Deploy outside 12:00–19:00 UTC.

## Review Focus

- **`cf-connecting-ip` absent or spoofed** — a direct `workers.dev` call may carry no IP header; an empty IP must not become a single shared bucket that locks every anonymous caller at once. Covered in Task 2, Step 1.
- **`OFFICE_IP` empty or unset** — the deploy script warns this disarms the office gate; it must not also mean "every office IP is lockable". Covered in Task 2, Step 1.
- **IPv6 and prefix entries** — `OFFICE_IP` entries ending in `.` or `:` are prefixes, per `officeGate`. The throttle's exemption must read them the same way or the office is exempt from the gate but not from the lock. Covered in Task 2, Step 1.
- **Clock-forward / bucket boundary** — a failure stream straddling the 10-minute boundary must not reset the count to zero and grant a fresh 20 attempts. Covered in Task 2, Step 1.
- **Token with no `aud` field at all** — a malformed or non-ID token must be refused, not pass a `undefined !== undefined` comparison. Covered in Task 1, Step 1.

---

### Task 1: Audience check in `authorize()`

**Files:**
- Modify: `engine/worker.js`
- Test: `scripts/security-test.js` (created here)

**Interfaces:**
- Produces: module const `GOOGLE_AUD` (string), and a pure block delimited by
  `/* SECURITY-PURE-BEGIN */` … `/* SECURITY-PURE-END */` containing
  `audOk(aud: any) -> boolean`, which Task 2 extends with throttle functions.

- [ ] **Step 1: Write the failing test** in `scripts/security-test.js`, following the `scripts/earnings-test.js` idiom (read `engine/worker.js`, slice the pure block between its markers, `eval`, assert):

```js
ok(audOk('1054155928251-ehfifr8bgd8bfaqa28uqm3bs225pkikr.apps.googleusercontent.com'), 'the real client id was refused');
ok(!audOk('999-attacker.apps.googleusercontent.com'), 'a foreign client id was accepted');
ok(!audOk(undefined), 'a token with no aud was accepted');
ok(!audOk(''), 'an empty aud was accepted');
ok(!audOk(null), 'a null aud was accepted');
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `node scripts/security-test.js`
Expected: FAIL with "markers not found" (the pure block does not exist yet).

- [ ] **Step 3: Add the pure block and the constant to `engine/worker.js`**, immediately above `async function authorize(`. Define `const GOOGLE_AUD = '<the client id>'` and `function audOk(aud)` returning `String(aud || '') === GOOGLE_AUD`, wrapped in the two markers.

- [ ] **Step 4: Run the test to verify it passes**

Run: `node scripts/security-test.js`
Expected: PASS.

- [ ] **Step 5: Wire it into `authorize()`** — in the `tokeninfo` branch, after `const t = await r.json();`, refuse when `!audOk(t.aud)`. Before throwing, best-effort tick KV key `audfail:<ukDate>` and write the offending audience to `sync_state` under job `securityAud` so the nightly sweep surfaces an unexpected client. The throw is `new AuthError('auth')`, same as every other refusal.

- [ ] **Step 6: Point the published config at the same constant** — replace the literal at the `oauth_client_id:` line in `getPublicConfig` with `GOOGLE_AUD` so the browser and the check can never drift apart.

- [ ] **Step 7: Verify the module still compiles**

Run: `node --input-type=module --check < engine/worker.js`
Expected: no output, exit 0.

- [ ] **Step 8: Commit**

```bash
git add engine/worker.js scripts/security-test.js
git commit -m "Engine refuses a Google token minted for any other OAuth client"
```

---

### Task 2: Per-IP failure throttle

**Files:**
- Modify: `engine/worker.js`
- Create: `engine/migrations/0xx-security-events.sql`
- Test: `scripts/security-test.js` (extended)

**Interfaces:**
- Consumes: the pure block and marker pair from Task 1.
- Produces, inside that block:
  - `ipKey(ip: string) -> string` — `''` for an absent IP, so anonymous callers share no bucket.
  - `officeExempt(officeIp: string, ip: string) -> boolean` — same prefix rule as `officeGate` (an entry ending `.` or `:` matches by prefix); `false` when `officeIp` is empty.
  - `throttleNote(state: Map, ip: string, now: number) -> {count: number, locked: boolean, justLocked: boolean}` — records one failure, rolling a 10-minute window without resetting mid-stream.
  - `throttleLocked(state: Map, ip: string, now: number) -> boolean` — read-only check used before auth work begins.
- Produces: D1 table `security_events (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, subject TEXT, detail TEXT, ip TEXT, created_at TEXT)`.

- [ ] **Step 1: Write the failing tests** in `scripts/security-test.js`:

```js
const S = new Map();
for (let i = 0; i < 19; i++) throttleNote(S, '1.2.3.4', 1000);
ok(!throttleLocked(S, '1.2.3.4', 1000), 'locked before the 20th failure');
const r = throttleNote(S, '1.2.3.4', 1000);
ok(r.locked && r.justLocked, 'the 20th failure did not lock');
ok(throttleLocked(S, '1.2.3.4', 1000 + 14 * 60000), 'lock expired before 15 minutes');
ok(!throttleLocked(S, '1.2.3.4', 1000 + 16 * 60000), 'lock outlived 15 minutes');
ok(!throttleNote(S, '1.2.3.4', 1000 + 16 * 60000).justLocked, 'justLocked fired twice for one lock');

/* a stream straddling the window boundary must not be handed a fresh 20 */
const B = new Map();
for (let i = 0; i < 19; i++) throttleNote(B, '5.6.7.8', i * 30000);
ok(throttleNote(B, '5.6.7.8', 19 * 30000).locked, 'a slow stream reset its own count');

/* an absent IP shares no bucket with anyone */
ok(ipKey('') === '' && ipKey(undefined) === '', 'an absent IP was given a bucket');
const N = new Map();
for (let i = 0; i < 40; i++) throttleNote(N, '', 1000);
ok(!throttleLocked(N, '', 1000), 'anonymous callers were locked as one');

/* the office is never locked, including prefix and IPv6 entries */
ok(officeExempt('203.0.113.9', '203.0.113.9'), 'an exact office IP was not exempt');
ok(officeExempt('203.0.113.', '203.0.113.44'), 'an office prefix was not exempt');
ok(officeExempt('2001:db8:', '2001:db8::5'), 'an IPv6 office prefix was not exempt');
ok(!officeExempt('', '203.0.113.9'), 'an empty OFFICE_IP exempted everyone');
ok(!officeExempt('203.0.113.9', '198.51.100.7'), 'a stranger was treated as office');
```

- [ ] **Step 2: Run them to verify they fail**

Run: `node scripts/security-test.js`
Expected: FAIL — `throttleNote is not defined`.

- [ ] **Step 3: Implement the four functions in the pure block.** Hold per-IP state as `{hits: number[], until: number}`; `throttleNote` drops timestamps older than the window, appends, and sets `until = now + 15min` when the surviving count reaches 20, returning `justLocked` only on the transition. Keep the map bounded the way `memo` does — clear it past ~2000 keys.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node scripts/security-test.js`
Expected: PASS.

- [ ] **Step 5: Write the migration** `engine/migrations/0xx-security-events.sql` creating `security_events` as specified, plus `CREATE INDEX IF NOT EXISTS security_events_at ON security_events (created_at)`. Number it after the highest existing migration.

- [ ] **Step 6: Apply the migration to the live database**

Run: the project's D1 execute path with the new file.
Expected: `security_events` present in the table list.

- [ ] **Step 7: Wire the throttle into the request path** in `engine/worker.js`:
  - A module-level `const THROTTLE = new Map()` beside the other module state.
  - After `ctx2.ip` is known but before route dispatch, refuse with `AuthError('auth')` when `throttleLocked(THROTTLE, ipKey(ip), Date.now())` and the IP is not `officeExempt(env.OFFICE_IP, ip)`.
  - In the existing `AuthError || LocationError` catch beside the `authfail:` counter, call `throttleNote` for non-exempt IPs; on `justLocked`, insert one `security_events` row (`kind` `'ip_lockout'`) and raise the existing `queueNotify(env, 'management', 'Security', …)` bell. Nothing is written on an ordinary failure.

- [ ] **Step 8: Verify the module still compiles**

Run: `node --input-type=module --check < engine/worker.js`
Expected: no output, exit 0.

- [ ] **Step 9: Commit**

```bash
git add engine/worker.js scripts/security-test.js engine/migrations/
git commit -m "Twenty refused calls from one address buys a fifteen-minute lock — never the office"
```

---

### Task 3: Sign-out means sign-out

**Files:**
- Modify: `engine/worker.js`

**Interfaces:**
- Consumes: nothing from Tasks 1–2.
- Produces: no new exports. Changes the `sessions` SELECT inside `authorize()` to include `last_seen`.

- [ ] **Step 1: Cut the memo window** — in `authorize()`, change the session memo TTL from `300000` to `60000`.

- [ ] **Step 2: Move the sliding renewal off the memo window** — add `last_seen` to the `SELECT … FROM sessions`, and run the 7-day `UPDATE` only when `last_seen` is null or more than an hour old. Keep it inside the existing `try/catch` so a write failure can never refuse a valid session.

- [ ] **Step 3: Verify the module still compiles**

Run: `node --input-type=module --check < engine/worker.js`
Expected: no output, exit 0.

- [ ] **Step 4: Confirm the renewal still fires** by reading the branch back: a session whose `last_seen` is two hours old must take the `UPDATE`, one seen five minutes ago must not. State the two cases in the commit body.

- [ ] **Step 5: Commit**

```bash
git add engine/worker.js
git commit -m "A killed session dies within a minute, and renews hourly instead of every five"
```

---

### Task 4: Deploy and verify against the live engine

**Files:**
- Modify: none.

**Interfaces:**
- Consumes: the committed branch from Tasks 1–3.

- [ ] **Step 1: Confirm the quiet window** — `date -u` must be outside 12:00–19:00 UTC.

- [ ] **Step 2: Record the rollback point** — save the currently deployed script to `~/.m98m/engine-rollback-20261213-presec.js` before uploading, so a bad deploy is one `curl` from undone.

- [ ] **Step 3: Run the full test file and the compile check one last time**

Run: `node scripts/security-test.js && node --input-type=module --check < engine/worker.js`
Expected: PASS, then no output.

- [ ] **Step 4: Deploy**

Run: `bash scripts/deploy-engine.sh`
Expected: `deployed · id m98m-engine`, every binding `OK`, and `office gate: ARMED`. **If `OFFICE_IP` reports MISSING or the gate reports OPEN, stop and roll back** — the throttle's office exemption depends on it.

- [ ] **Step 5: Wait for propagation, then smoke-test the live engine**

```bash
sleep 45
curl -s -X POST https://m98m-engine.m98m786.workers.dev/ -H 'content-type: application/json' -d '{"action":"enginePing"}'
curl -s -X POST https://m98m-engine.m98m786.workers.dev/ -H 'content-type: application/json' -d '{"action":"myProfile","idToken":"not-a-real-token"}'
```
Expected: `{"ok":true,"data":{"pong":…}}`, then `{"ok":false,"error":"auth"}` — refused, and refused the same way it always was.

- [ ] **Step 6: Prove the audience check is live, not just deployed** — confirm the `securityAud` row in `sync_state` is absent (no staff sign-in has been refused) and the `audfail:` counter is zero or unset. A non-zero counter within the first hour means a real client was missed: roll back and report before the office opens.

- [ ] **Step 7: Confirm the office can still sign in** — ask Zaid to load the portal and confirm one real sign-in and one page load before the team arrives.

- [ ] **Step 8: Commit the branch to `main` and push**

```bash
git checkout main && git merge --ff-only sec-phase1-13dec && git push origin main
```

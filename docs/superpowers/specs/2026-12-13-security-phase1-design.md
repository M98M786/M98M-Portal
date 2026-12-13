# M98M Security Hardening — Phase 1 Design

*Owner: Zaid Bin Kaleem. Approved 13 Dec 2026. Audit by Claude, same night.*

## Intent and why

Zaid asked for a standing cyber-security agent over the whole M98M estate: audit for
holes, fix them, then watch live and email `zaidkaleem987@gmail.com` and
`m98m786@gmail.com` the moment something looks wrong. Nothing in the system can send
mail today, so alerting is new build (Phase 2, transport: **Resend**). Phase 1 is the
hardening the watch should not have to watch for.

The estate is interconnected: one engine Worker (`m98m-engine`, ~41k lines) fronts the
staff portal, the advertising portal and every sync job, backed by one D1 database, with
Apps Script as a data backend and Google Sign-In as the only identity. A single
authentication defect is therefore a whole-company defect.

## Goals

- Close the authentication hole that lets a token from a foreign OAuth client in.
- Make brute-force and probing cost something, without ever locking out the office.
- Make sign-out mean sign-out.
- Ship all three in one deploy, in the quiet window, with a one-command rollback ready.

## Non-goals

- The live watch, the alert tripwires and the Resend transport — that is Phase 2.
- Containment actions (kill sessions, block IP, freeze account) — Phase 3.
- Any change to roles, permissions, or what any screen shows.

## Anti-goals (failure even if it "works")

- **Locking the team out.** The office must keep working at 17:00 PKT. Any change that
  could refuse a legitimate staff sign-in is wrong, however secure.
- **Raising the Cloudflare bill.** D1/KV writes already spiked the bill once (Oct, $5 →
  $55). A per-request counter that writes per failure is forbidden; counting happens in
  isolate memory and only a *lockout* is durable.
- **Security that depends on source secrecy.** The source has been public for months;
  assume it is mirrored. Every fix must hold with the attacker reading the code.

## Constraints

- Deploy is `bash scripts/deploy-engine.sh` from a worktree of `origin/main`; bindings are
  preserved by `keep_bindings` contract. The shared checkout must not be edited.
- The engine has no runtime test harness. The project's idiom is a marked pure block in
  `engine/worker.js` lifted into Node by a `scripts/*-test.js` file.
- Sole OAuth client, verified across all 40,948 lines and in Apps Script:
  `1054155928251-ehfifr8bgd8bfaqa28uqm3bs225pkikr.apps.googleusercontent.com`.
- Office hours ≈ 12:00–19:00 UTC (17:00–24:00 PKT). Deploy outside them.

## Approaches considered

**1. Harden the engine in place (chosen).** Three surgical edits to `authorize()` and the
error path, one new D1 table, one new test file, one deploy. Smallest blast radius, and
it fixes the defect where every caller actually passes.

**2. Put Cloudflare Access / a WAF in front of the Worker.** Rejected: the portal is a
static GitHub Pages site calling the Worker cross-origin from staff browsers worldwide;
Access would demand a second login and break the ads portal and every sync job. The
office-IP gate already covers location.

**3. Move authentication back behind Apps Script, which already checks audience.**
Rejected: it works against the whole point of the engine (Apps Script is the slow path
being retired), and Apps Script is frozen at its 200-version limit anyway.

## The decisions

**Audience check.** `authorize()` verifies `t.aud` equals the single client ID before
trusting the email. A mismatch is counted and written where the nightly sweep reads it, so
an unexpected client is visible within hours rather than silently refused. Fail-closed.
Affects the sign-in path only — live sessions are untouched, so no one is logged out by
the deploy.

**Per-IP throttle.** Failures are counted per IP in isolate memory: free, and an attacker
is refused from memory without any write at all. 20 failures in 10 minutes locks that IP
for 15 minutes. **IPs in `OFFICE_IP` are never locked.** A lockout writes exactly one row
to a new `security_events` table — the durable record Phase 2's watch and email read from.
A locked caller gets the ordinary `auth` refusal, so the lock is not an oracle.

**Sign-out means sign-out.** The session memo drops from 5 minutes to 1, so a killed
session dies within a minute. The sliding 7-day renewal, which the memo window used to
throttle, moves onto `last_seen` instead and only writes when the row is more than an hour
stale — revocation gets 5× faster *and* D1 session writes drop roughly 12×.

## Left to the builder

Exact wording of comments, the shape of the test fixtures, and where in the file the pure
block sits. Thresholds, table columns and the client ID are fixed above.

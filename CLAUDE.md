# M98M Portal — standing laws for any Claude working in this repo

## Advertising: pause only (owner, 20 December 2026 — "PPC Automation: The Final Rules")

**The portal never ends, removes or archives a pay-per-click (CPC) ad, and never ends a campaign.**
"Stopped" means the CPC ad is **paused**, and nothing else. An ended ad's data can no longer be pulled, so
every rule, job, button and sync-key route in `engine/worker.js` pauses:

- the PPC rules (`adtPpcSend`) send `adStatus: PAUSED` / `ACTIVE` only;
- `campaignRemoveItem` pauses a CPC ad instead of deleting it (pay-per-sale ads may still be removed);
- `ebayRestCall` refuses `/ad_campaign/{id}/end` and refuses `bulk_delete_ads_by_listing_id` on a
  cost-per-click campaign;
- a manual decision (a hold, a blacklist, a pause by hand) stands: no rule turns an ad on that a person
  turned off.

Pay-per-sale (General / General Dynamic) memberships may be added and removed: they cost nothing unless
the item sells.

## The instructions page is part of every change (owner, 21 December 2026)

`frontend/view-instructions.js` ("All instructions") holds, page by page, the rules and regulations the
portal actually runs — as a workflow and as bullet points. **When a rule, a timing, a threshold, a job's
slot or a page changes, the matching entry in its `SECTIONS` array changes in the same commit, and that
entry's `checked` date moves to the day it was re-read.** A rule that runs and is not written there is a
rule nobody can follow. A new page gets a new entry — in `SECTIONS` **and** in that page's group in
`DEPTS` at the top of the same file, or it will not appear in the sidebar rail — and a deleted page
loses its one.

The same page carries the rebuild blueprint (owner, 22 December 2026: enough to stand the system up again if
everything is lost). `scripts/build.py` writes `blueprint/` from the source, so never edit those files by hand:
commit them with the build. `docs/REBUILD.md` is the hand-written part; when a key, a trigger, a deploy step, a
backup or a money rule changes, it changes in the same commit.

## Working rules

- Build with `python3 scripts/build.py`, gate with `bash scripts/adtool-check.sh`, compare against a pristine
  `origin/main` worktree — nothing new may fail. Deploy the engine from `main` only.
- This repository is public: no secret, token, IP address or e-mail address in any file.
- `engine/crons.json` must equal the worker's cron map (a unit test pins it); any DDL change moves
  `ADTOOL_SCHEMA_VERSION` and `ADTOOL_SCHEMA_DDL_HASH`.
- Every change gets an entry in `docs/HANDOVER-LOG.md`.

## The PPC workflow as of 24 Dec 2026 (owner)
- **New listings:** no Smart campaign, no Morning peak. At 00:05 UTC the portal hands every listing that went live the day before to the
  **revision agent** (stage `launch`, the queue). The agent studies the item, Terapeak and eBay's suggested keywords, builds a manual
  keyword campaign (relevant keywords, 3–5 phrase/broad for discovery, negatives from day one, £3 a day, bids 0.20 where eBay asks for a
  higher bid else 0.15/0.10, live inside 09:00–13:00 UK) and hands back with `campaign_id` + `start_day`. The portal makes it an all-day row
  (07-00, 07:00 to midnight) on that campaign; day 1 = 06:00 of the start day; the £2 brake, £5 stages, 72 h and 7 d, the night and the dawn apply unchanged.
  `adtool_ppc_launch_mode = smart` brings the old Smart + Morning-peak path back.
- **Rev1 (72 h) and rev2 (7 d)** happen in that same campaign and carry keyword hygiene (negatives, keywords stopped over £3 in 72 h or
  non-performing over 7 days, fresh research). No new campaign at rev2.
- **The Morning peak** is for the command centre's items and the morning test only. **Every CPC ad is paused 00:01–07:01 UK** (the midnight night, 28 Dec; 21:59 before) and put back
  exactly as it stood (Rule 16/17, 23 Dec); the picture of midnight is read from eBay itself for the desk campaigns. **A pause a person
  makes** (on eBay, or with the Pause / Remove buttons, written as decision `hand`) **is management's**: the dawn, the protected-list
  refresh and the peak switch never undo it (28 Dec). **Rule 18** moves keyword and per-item Smart max-CPC bids by 7-day ROAS once switched on.
- **New item approval (28 Dec):** no new listing gets a PPC campaign until Management approves it on the New item approval page
  (`adtool_ppc_approval`, gate key `adtool_ppc_approval_gate`, on unless 'off'). The 00:05 hand-over, the Smart enrolment and the
  7 Dec own campaigns all take approved listings only; disapproved ones never enter PPC (General Dynamic / General untouched).
- **The duplication check (28 Dec):** `adtoolDupCheck` every quarter hour (`12-59/15`) reads eBay itself for the desk campaigns
  (two or more listings) and sets the mirror's ad rows to eBay's word; reads only.
- The agent's standing prescript: `M98M-Advertising-Tool-handover/switch-on-2026-12-21/REVISION-AGENT-PRESCRIPT-v2.md` (not in the repo).

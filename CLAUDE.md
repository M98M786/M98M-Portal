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

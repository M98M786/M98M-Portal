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

## Working rules

- Build with `python3 scripts/build.py`, gate with `bash scripts/adtool-check.sh`, compare against a pristine
  `origin/main` worktree — nothing new may fail. Deploy the engine from `main` only.
- This repository is public: no secret, token, IP address or e-mail address in any file.
- `engine/crons.json` must equal the worker's cron map (a unit test pins it); any DDL change moves
  `ADTOOL_SCHEMA_VERSION` and `ADTOOL_SCHEMA_DDL_HASH`.
- Every change gets an entry in `docs/HANDOVER-LOG.md`.

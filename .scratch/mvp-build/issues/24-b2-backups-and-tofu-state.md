# 24: Backblaze B2 backups, restore test and OpenTofu state

**What to build:** Backblaze B2 (EU Central, free 10 GB, no card) is set up and everything that needs it runs for real: OpenTofu is applied with its state in B2, the production database is backed up nightly with an age-encrypted dump, and the monthly restore test has passed once. The code, workflows and a local smoke test for all of this already exist from ticket 02 (`infra/`, `scripts/ops/backup-*.sh`, `.github/workflows/backup.yml`, `restore-test.yml`, `docs/infra.md`, `docs/backups.md`); what is missing is a B2 account setup and real runs.

**Blocked by:** 02: Release, infrastructure and ops pipeline

**Status:** in-progress

**Phase:** production (deferred by Vang on 2026-11-13: the owner-only and friends phases run without backups, on Neon's own restore window; this ticket must be done before real users, and ticket 23 stays blocked on it)

**Roadmap week:** 1

- [ ] A Backblaze B2 account exists with the **EU Central (Amsterdam)** region and no payment method; buckets `stamina-tfstate` (all versions kept) and `stamina-backups` (lifecycle: hide after 31 days, delete 1 day after hiding) exist and are private; the decision is recorded in `docs/infra.md`
- [ ] A key scoped to `stamina-tfstate` is in `.env` and the repository secrets; `infra/tofu.sh` applies `infra/envs/production` with state in B2; existing Pages, Neon and Sentry resources are imported and a second `tofu plan` shows no changes
- [ ] `BACKUP_S3_BUCKET`, `BACKUP_S3_ENDPOINT`, `BACKUP_S3_REGION`, `BACKUP_S3_ACCESS_KEY_ID` and `BACKUP_S3_SECRET_ACCESS_KEY` are set (key scoped to the one bucket); `infra-plan.yml` runs a real plan on a PR that touches `infra/`
- [ ] A real nightly backup run writes an age-encrypted dump to the EU bucket; the 30-day prune is exercised, and the lifecycle rule is seen to remove the hidden decoy; the age private key copy in Vang's password manager is confirmed
- [ ] A real monthly restore test restores the latest dump into a scratch Neon branch, reports `RESULT=pass`, and deletes the branch
- [ ] Failures are visible: a deliberately failed run (wrong key or empty bucket) turns the workflow red and emails Vang

## Notes

- Parked from ticket 02 by Vang on 2026-10-30 (Cloudflare R2 may ask for a card).
- **Switched from Cloudflare R2 to Backblaze B2 on 2026-11-13.** Reason: R2 needs a card or PayPal on file before it turns on, even within its free 10 GB; B2's free 10 GB asks for none, so the pipeline can run in Phase A. Phases: A is Vang alone, B is a few friends, C is production. The backups matter from the first friend onwards, and the rule "nothing needs a card until Phase B" holds. The backups are age-encrypted before upload, so Backblaze (a US company) only ever stores ciphertext.
- What changed in the repo: `scripts/ops/backup-r2-env.sh` became `backup-s3-env.sh` (variables `BACKUP_S3_*`, plus a `BACKUP_S3_REGION`), the R2 bucket and lifecycle resources left OpenTofu (the Cloudflare token no longer needs R2), `infra/bootstrap.sh` was deleted (the two B2 buckets are made by hand: a configuration cannot create the bucket that stores its own state), `versions.tf` points the S3 backend at B2 with `use_lockfile = false`, the setup script is now `scripts/ops/b2-setup-wizard.sh`. B2 buckets are versioned, so the nightly prune only hides files; the bucket's lifecycle rule deletes them for good.
- Unverified until this ticket: real B2 S3 behaviour (`head-object`, `list-objects-v2`, `delete-object` as a hide, the checksum env vars), OpenTofu's S3 backend against B2 and that B2 has no conditional writes (hence no lockfile), Neon role privileges for `CREATE DATABASE` in the restore test, `pg_dump` 17 against Neon, the PGDG install on `ubuntu-latest`, and the Sentry/Cloudflare provider permission names.
- Tickets 21 (daily digest shows backup and restore results) and 23 (restore test passed within 30 days) depend on this.
- Prepared 2026-11-09 and reworked 2026-11-13: `scripts/ops/b2-setup-wizard.sh` walks Vang through every manual step and ends with the prune check, the restore test and the failure drill. Already set from ticket 02 (not touched by the wizard): variable `BACKUP_AGE_PUBLIC_KEY`, secrets `BACKUP_AGE_PRIVATE_KEY`, `PROD_DATABASE_URL`, `NEON_API_KEY`, variables `NEON_PROJECT_ID`, `NEON_PARENT_BRANCH`. Still missing: `BACKUP_S3_*`, `TF_STATE_ACCESS_KEY_ID`, `TF_STATE_SECRET_ACCESS_KEY`, `TOFU_CLOUDFLARE_API_TOKEN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `NEON_DEV_BRANCH_ID`.
- Local checks re-run after the switch: `smoke.sh` (all pass, against a fake `aws`), `infra/test/ops-scripts.test.mjs` (57 pass), `tofu validate` and `tofu test` (4 pass), `tofu fmt -check`, shellcheck. `smoke.sh` had a real bug fixed earlier: under `pipefail`, `strings | grep -q` died of SIGPIPE, which failed the two control checks and would have made the "encrypted file leaks plaintext" check pass wrongly.
- No box is ticked: each needs a real B2 account, key or run.

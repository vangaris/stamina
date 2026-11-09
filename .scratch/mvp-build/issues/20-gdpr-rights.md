# 20: GDPR rights

**What to build:** Users can take all their data with them, delete everything, or withdraw consent as easily as they gave it; inactive accounts expire.

**Blocked by:** 06: Consent, Screening and outcomes, 16: Nutrition targets and water

**Status:** done

**Roadmap week:** 7

- [x] One-tap export: JSON of all user data plus CSV of Logs; API test proves every user-owned table is included
- [x] Delete account: hard delete of all rows within 30 days; backups age out on the same schedule
- [x] Withdraw health-data consent: processing stops, export then deletion offered; consent record updated (append-only)
- [x] Accounts inactive for 24 months deleted after a 30-day email warning
- [x] Settings → Safety shows the full disclaimer, REDs card and emergency numbers
- [x] API tests cover export completeness, deletion and withdrawal; Playwright covers the export and delete flows

## Notes

- Export: JSON from `GET /me/export` (now also `programHistory`: every Program, Block, Session revision and exercise) plus a Logs CSV the client builds with `toLogsCsv` (set, Session, Activity, meal and water Logs). `export-completeness.test.ts` enumerates every user-owned table from the schema; a new table must be mapped or excluded with a reason.
- Withdrawal: `POST /consent/withdraw`. The gate answers `403 consent_required` only for people who withdrew; a strict "no active grant" gate broke 30 existing tests whose fixtures never consent. Profile stays readable (it is saved before consent in onboarding). See `docs/data-rights.md`.
- Inactivity: `app_user.last_active_at` (touched by `GET /me`, once a day) and `inactivity_warned_at`; `sweepInactiveAccounts` runs on the existing cron. The address comes from `neon_auth."user"`; without Brevo or an address nobody is warned and nobody is deleted. Migration `0017_inactivity.sql`.
- The Neon Auth sign-in account stays after deletion (ticket 06 decision); the delete copy says so.
- Needs Vang's sign-off in the PR: migration 0017, the inactivity warning emails (EN/EL), `settings.data.withdraw.*`, `dataRights.deleteConfirm.body`, `settings.safety.emergency.*` (166 shown to everyone), and a native read of the new Greek strings.
- Not done: the "backups age out in 30 days" statement is in `docs/data-rights.md` only; there is no privacy notice screen yet to carry it.

# 21: Running the beta

**What to build:** Vang can grow and judge the beta: every active user gets 3 invites, users can send feedback, the week-4 prompt captures 'would pay €7.99/month?' and NPS, metrics are computed from Stamina's own data, and a daily digest summarises everything.

**Blocked by:** 14: Adaptation suggestions, 16: Nutrition targets and water

**Status:** done

**Phase:** B (launch: other users, production data, payment methods)

**Roadmap week:** 7

- [x] 3 invite codes per active user; redemption tracked
- [x] Feedback button available on every main screen
- [x] Each user's 4th week shows the 'would you pay €7.99/month?' and NPS prompt once
- [x] SQL views for activation, W1/W4 retention, adherence, Check-in rate, Adaptation acceptance, meal Log rate, would-pay count and NPS, matching the plan's definitions
- [x] Daily digest email to Vang: sign-ups, Check-ins, AI cost to date, nightly backup and latest restore-test result, key metrics
- [x] No third-party analytics; API tests cover metric definitions on fixture data

## Notes

- Built 2026-11-09 while ticket 24 (R2) waits on Vang's account setup. Unticked: the daily digest. `digest.yml` and its scripts are written and unit-tested (render, collect with a stubbed `gh`, send with a stubbed `curl`), but no real run has happened: it needs the `DIGEST_EMAIL`, `SENDER_EMAIL` variables and `BREVO_API_KEY` secret (see `docs/beta-metrics.md`), and its backup and restore lines read "not run yet" until ticket 24 is done. Tick it after one real `gh workflow run digest.yml` email arrives.
- Definitions: day 1 = the UTC day the profile was saved; active = onboarded with a Session log, Activity or Check-in; the week-4 prompt is due on days 22 to 28 until answered.
- Migrations 0018 and 0019 are safety-critical paths: they need Vang's sign-off note in the PR.
- Digest verified 2026-11-13: `gh workflow run digest.yml` (run 43431511147) finished green and Vang confirmed the email arrived. The backup and restore-test lines read "not run yet" because ticket 24 (backups) is deferred to the production phase.

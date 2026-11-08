# 19: Reminders and iOS install guide

**What to build:** Users get one daily Check-in reminder at the time they choose, by push when the app is installed or by email otherwise, and iOS users are guided to install the app.

**Blocked by:** 13: Check-in and stop flags

**Status:** done

**Roadmap week:** 6

- [x] Reminder time setting; delivered at the user's local time (time zone aware)
- [x] Web push (VAPID) when installed and permitted; Brevo email otherwise; reminder permission asked after the first Check-in
- [x] Scheduled sender via Deno Deploy cron if available, else a GitHub Actions schedule calling an internal endpoint. _Deviation on purpose: a Cloudflare Cron Trigger (every 15 minutes, free on the Workers Free plan) calls the Worker's `scheduled` handler directly, because the repo is private and a 15-minute GitHub Actions schedule needs about 2,900 of its 2,000 free minutes a month; there is no internal endpoint. See `docs/reminders.md`._
- [x] iOS users see a one-screen Add-to-Home-Screen guide after the reveal; the app requests persistent storage
- [x] API tests cover local-time scheduling across time zones and channel choice

## Not verified live

Proven offline only (fake push and email senders, the RFC 8291 test vector, Playwright with push faked). Unverified until the secrets are set: a real push service accepting the VAPID request, Brevo delivering, the Cron Trigger firing on the Free plan (CPU limit per run), `wrangler deploy --triggers`, and iOS Add-to-Home-Screen detection on a device. Setup runbook: `docs/reminders.md`.

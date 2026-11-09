# Reminders

One reminder a day to send the Check-in, at the time the person chooses, in their own time zone: **Web Push** when the app is installed and notifications are allowed, **email** otherwise. Nothing here needs a payment method (Phase A): Web Push, Brevo's free plan and a Cloudflare Cron Trigger are all free. Code: `apps/api/src/reminders` (module), `apps/api/src/routes/reminder-routes.ts`, `packages/domain` (`isReminderDue`, `localMomentOf`), `scripts/ops/vapid-keys.mjs`; the web side is `apps/web/src/features/push-notification` and the app-core reminder handlers.

## What a reminder is

- **Fixed text, no health data.** The push message is `{ "title", "body", "url": "/today" }` and the email carries the same title and body, a link to `<web origin>/today` and one line saying why it was sent. The words (EN and EL, informal «εσύ») are in `apps/api/src/reminders/copy`; they carry no score, no Check-in answer and no name. The language is the person's profile language (English when there is no profile yet).
- **At most one per person per local day.** A reminder is sent for a local calendar day, never twice for it.
- **Not when the Check-in is already done.** If the person sent a Check-in dated that local day, nothing is sent.
- **Saving never sends on the spot.** `PUT /reminders` only stores; the scheduled sender does the sending, at the next 15-minute slot. A time already inside the 2-hour catch-up window (for example saving 09:00 at 09:20) therefore fires at the next slot after saving, not at once and not never.

## The settings and the device

One `reminder` row per person (migration `0016_reminder.sql`; RLS owner policy, forced, the app role reads and writes only its own row; Postgres check constraints keep the time on a quarter hour and the three push columns all set or all null). The sender runs as the table owner and so reads every row.

| Column                                   | Meaning                                                                                                          |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `enabled`, `local_time`, `time_zone`     | The settings, all set once saved and all null while only a device is registered. `HH:MM` on a quarter hour (`REMINDER_SLOT_MINUTES`) in an IANA zone. |
| `email`                                  | Where the reminder goes without a registered device; may be null. See "The email address" below.                  |
| `push_endpoint`, `push_p256dh`, `push_auth` | The Web Push subscription of one device. The keys never leave the server: not in an answer, not in the export. |
| `last_sent_on`                           | The local day the sender last claimed. Keeps the day to one reminder.                                             |

| Route                                   | Does                                                                                                                              |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `GET /reminders`                        | `ReminderState`: the settings (null before the first save), whether a device is registered, and `vapidPublicKey` (null when the server cannot send push; a browser subscribes with it). |
| `PUT /reminders`                        | Saves the settings. The device and `last_sent_on` are kept, unless the time or the time zone changed: then `last_sent_on` is reset, so the new time can still fire today. |
| `PUT /reminders/push-subscription`      | Registers this device (replacing an earlier one). Works before any settings exist.                                                 |
| `DELETE /reminders/push-subscription`   | Removes the device; the reminder then goes by email.                                                                              |

All four need the Bearer JWT; an invalid body is a `400 invalid_request` and is never echoed. A reminder is in `GET /me/export` (settings and whether a device is registered, never the keys).

## The sender

`sendDueReminders(db, senders, now)` (`apps/api/src/reminders/send-due-reminders.ts`) is one run. The Worker's `scheduled` handler calls it every 15 minutes through `composeApi(...).runScheduled(scheduledAt)`, with the trigger's scheduled time as `now`. For every enabled reminder:

1. **Due?** `isReminderDue` (domain): the person's local clock has reached the chosen time, is less than `REMINDER_CATCH_UP_MINUTES` (120) past it, and `last_sent_on` is not their local day. The catch-up window exists because a cron trigger can run late, and a late run still sends; it never crosses local midnight. Daylight saving: a local time that does not exist (the clocks jump over it) is reached at the first instant after the jump; one that happens twice is due on both passes and `last_sent_on` stops the second.
2. **Check-in done for that local day?** Skip.
3. **A channel to use?** A registered device with an available push sender, or an email address with an available email sender; otherwise skip (and the day is not claimed).
4. **Claim the day atomically** (`UPDATE reminder SET last_sent_on = <local date> WHERE ... last_sent_on IS DISTINCT FROM <local date> ... RETURNING`). Only the run that wins the claim sends, so two overlapping runs cannot double-send. The claim also requires `local_time` and `time_zone` to be what the run read, so a save between the read and the claim cannot fire the old slot. Claiming before sending is **deliberately at-most-once**: a run killed by the Free plan's CPU or wall-clock limit after the claim and before the send loses that day's reminder (the day is not given back, because nothing says whether the message went out). A reminder lost now and then is better than a person getting two.
5. **Send by the channel rule.** The registered device by push. If the push service answers 404 or 410 the subscription is gone: it is deleted and the reminder falls back to email in the same run. Any other push failure also falls back to email (the device is kept). With no device it is email when an address is stored.
6. **If every channel that was tried failed, give the day back** (`last_sent_on` restored) so the next run inside the catch-up window tries again. One person's failure, or a throw, never stops the rest: a throw is counted `failed` and logged as `{"event":"reminder_error","error_type":"<error class name>"}` (never the message, which may carry an endpoint or an address); a failed release of the claim is logged the same way.

People who withdrew the health-data consent are left out of the read (`readScheduledReminders`): the Check-in is health data, so they get no reminder until they consent again ([data-rights.md](data-rights.md)).

The same cron invocation then runs the inactivity sweep (`sweepInactiveAccounts`: warns accounts unused for nearly 24 months and deletes the warned ones that did not come back) with the same email sender; it needs the Brevo settings, and without them nobody is warned or deleted. The two jobs are independent: a failure in one is reported and does not stop the other; the sweep logs `{"event":"inactivity_sweep","warned":..,"noAddress":..,"failed":..,"deleted":..}` ([data-rights.md](data-rights.md)).

The result is counts only, `{ considered, sentPush, sentEmail, skipped, failed }` (`considered` is the sum of the others), and the Worker logs one line: `{"event":"reminders_run","considered":..,"sentPush":..,"sentEmail":..,"skipped":..,"failed":..}`. No address, endpoint, key or name is ever logged or returned.

## Channels

- **Push** (`createWebPushSender`): Web Push with VAPID, written on `fetch` and Web Crypto only (no `web-push` package, no Node compatibility flag), so it runs in a Worker as it is. The message is encrypted for the one device with RFC 8291 `aes128gcm` (ECDH P-256 plus HKDF-SHA-256 plus AES-128-GCM, one record) and sent with a VAPID `Authorization: vapid t=<ES256 JWT>, k=<public key>` (RFC 8292; token valid 12 hours, audience the push service's origin), `TTL` (the catch-up window, 7200 s) and `Urgency: normal`. `apps/api/test/web-push.test.ts` reproduces the RFC 8291 Appendix A example byte for byte, opens a message with an independent decrypter and verifies the VAPID signature with the public key. Apple, Google and Mozilla push services charge nothing. **Endpoint allowlist (SSRF):** the server posts to whatever endpoint is stored, so an endpoint is accepted only on a known push service: `https`, no user name or password, port 443, a host name (never an IP address) equal to or under `fcm.googleapis.com`, `updates.push.services.mozilla.com`, `push.apple.com` (covers `web.push.apple.com`) or `notify.windows.com` (`PUSH_SERVICE_HOST_SUFFIXES`, `isPushServiceEndpoint` in `packages/domain`). `PUT /reminders/push-subscription` answers 400 for any other endpoint, and the sender checks again before it fetches (no request, `Failed`). Requests use `redirect: 'manual'` and a 3xx answer is `Failed`, so a push service cannot bounce the server elsewhere. A browser on another push service cannot register a device; the email fallback applies to it.
- **Email** (`createBrevoEmailSender`): `POST https://api.brevo.com/v3/smtp/email` with the `api-key` header, a plain-text body. Brevo's free plan sends 300 emails a day and needs no card; the `SENDER_EMAIL` must be a verified Brevo sender (`scripts/ops/brevo-setup.sh`).
- Either channel is **unavailable** (the default, like the AI provider) until all its settings exist; the sender run then skips it. A half-set channel fails fast at start-up, naming the settings (never the values).

## Why a Cloudflare Cron Trigger

The ticket's wording was "Deno Deploy cron if available, else a GitHub Actions schedule calling an internal endpoint". Deno Deploy is gone (see [infra.md](infra.md)), and the Actions schedule does not fit: the repository is private, so GitHub Actions has only **2,000 free minutes a month**, and a run every 15 minutes is 96 a day, about **2,900 runs (each billed at least a minute) a month**. A Cloudflare Cron Trigger is **free on the Workers Free plan** (5 cron triggers per account; this uses 1), calls the Worker's `scheduled` handler directly, and needs no internal endpoint to protect. `scripts/workers-deploy.mjs production` passes `--triggers "*/15 * * * *"` to `wrangler deploy`; previews never do (they would burn the Free plan's 5 triggers, and a preview runs against a preview database).

Free-plan limits that apply to a run (https://developers.cloudflare.com/workers/platform/limits/, read 2026-11-08): **10 ms CPU** per Cron Trigger invocation and **50 subrequests** (outbound `fetch` calls) per invocation, so one run sends at most about 50 reminders. Waiting on the network or the database does not count as CPU. More than 50 sends in one slot makes the later ones fail (counted `failed`, claim released), and they go out on the next slot inside the 2-hour window. That is far above the owner-only and invite-only beta; revisit it before launch (the Paid plan raises both limits, and so does moving the sender to a host without them).

## Runbook: switching it on

Needs `CLOUDFLARE_API_TOKEN` (Workers Scripts edit) and `CLOUDFLARE_ACCOUNT_ID` in the environment, as for any `wrangler` command ([infra.md](infra.md), "Runbook: Cloudflare token and Workers"). Everything below is free.

1. **Make the VAPID key pair.** Nothing is written to disk; copy the two lines it prints.
   ```bash
   node scripts/ops/vapid-keys.mjs
   ```
2. **Email: verify a sender and make an API key** (skip it for push only). `scripts/ops/brevo-setup.sh` verifies `SENDER_EMAIL`; the API key is Brevo > SMTP & API > API keys (the same `BREVO_API_KEY` as in [infra.md](infra.md)).
3. **Set the Worker secrets**, each with its own prompt (a secret is the right kind even for the public key and the sender address: a later deploy never removes a secret, but it does remove dashboard variables it did not set):
   ```bash
   pnpm --filter @stamina/api exec wrangler secret put VAPID_PUBLIC_KEY  --name stamina-api
   pnpm --filter @stamina/api exec wrangler secret put VAPID_PRIVATE_KEY --name stamina-api
   pnpm --filter @stamina/api exec wrangler secret put VAPID_SUBJECT     --name stamina-api   # mailto:you@example.eu or https://...
   pnpm --filter @stamina/api exec wrangler secret put BREVO_API_KEY     --name stamina-api
   pnpm --filter @stamina/api exec wrangler secret put SENDER_EMAIL      --name stamina-api
   pnpm --filter @stamina/api exec wrangler secret put SENDER_NAME       --name stamina-api   # optional, default "Stamina"
   ```
   Push needs the first three together, email the next two (the name is optional). A preview Worker is not given these: it has no schedule and sends nothing.
4. **Attach the cron trigger.** The next production deploy does it (`release.yml` runs `scripts/workers-deploy.mjs production`). To attach it before a release, run that script by hand with the release environment. Check the Worker's cron triggers in the Cloudflare dashboard (Workers & Pages > `stamina-api` > Settings; the label of that section may differ): it lists `*/15 * * * *`.
5. **Watch one run.** `pnpm --filter @stamina/api exec wrangler tail stamina-api --format json` shows a `reminders_run` line every 15 minutes. Set a reminder in the app for the next quarter hour and expect `sentPush` or `sentEmail` to be 1 at that time.

Changing the VAPID key pair later invalidates every stored push subscription (browsers subscribed with the old public key), so people would have to turn notifications on again. Keep a copy of the private key.

## Local development and tests

- There is no scheduler on the Node dev server (`pnpm --filter @stamina/api dev`): settings and device registration work, nothing is sent. To run the Worker with its trigger: `pnpm --filter @stamina/api exec wrangler dev --test-scheduled`, then `curl "http://localhost:8787/cdn-cgi/local/scheduled"` (put the settings in `.dev.vars`).
- API tests (`pnpm --filter @stamina/api test`) cross the real Hono app, real Postgres and the fake channels (`test/support/fake-push-sender.ts`, `fake-email-sender.ts`; `startTestApi` exposes them and `sendReminders(at)`): `test/reminders.test.ts` (settings, row-level security, local time across Athens, Los Angeles and Auckland with a clock the test owns, the catch-up window, a time change, a daylight saving day each way, the channel rule, the Greek copy, the Check-in skip, overlapping runs, one failure not stopping the rest), `test/reminders-scheduled.test.ts` (the scheduled entry point through `composeApi`, the real adapters over a stubbed `fetch`), `test/web-push.test.ts` (RFC 8291 and RFC 8292), `test/brevo-email-sender.test.ts`, `test/reminders-config.test.ts`. `infra/test/ops-scripts.test.mjs` covers `vapid-keys.mjs` and the production-only `--triggers` flag.

## The email address

The address is **what the signed-in client sends** in `PUT /reminders`; the API does not check that it belongs to the person. Anyone with an account can therefore point their reminder at an address that is not theirs, and that address would get one fixed, harmless line a day (it carries no personal data, and says why it was sent). That is acceptable for the invite-only beta, where every account is someone invited. **Revisit before launch**: take the address from the verified sign-in identity on the server, or confirm it with a one-time link, and add an unsubscribe.

Other limits to know: two accounts that share one browser share one push subscription until the first signs out and removes it (the client calls `DELETE /reminders/push-subscription` best effort when signing out, in the `SignOut` handler and after account deletion on the Referred screen, and unsubscribes the browser); a push that the push service accepted but never delivered looks like a success; a push that failed after the push service did deliver it would also send an email.

## Not verified against live services

Written from the documentation and tested with fakes; nothing here has run against a live account:

- A real push service (Apple, Google, Mozilla) accepting these messages and this VAPID token. The encryption is checked against the RFC 8291 example and the token against its public key, but no push service has been called.
- The live Brevo API accepting the request, with the free plan and an unverified-domain sender.
- `wrangler deploy --triggers` (documented as `--triggers`, `--schedule`, `--schedules`) attaching the cron trigger from the script, and a later deploy without the flag leaving it in place.
- `Intl.DateTimeFormat` with an explicit `timeZone` and `hourCycle: 'h23'` giving the same answers in the Workers runtime as in Node (the tests run on Node 22).
- That one run's CPU time stays inside the Free plan's 10 ms with many due reminders (each push is one ECDH, three HKDF, one AES-GCM and one ECDSA signature, all native).

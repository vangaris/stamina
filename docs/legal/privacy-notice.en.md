# Privacy notice (English)

> **DRAFT. Not legal advice.** AI-drafted from the repository docs (`docs/data-rights.md`, `docs/backups.md`, `docs/observability.md`, `docs/reminders.md`, `docs/ai.md`). Needs Vang's read and a lawyer's review before any real user sees it. The Greek version (`privacy-notice.el.md`) is the authoritative one for the beta. Items in [brackets] are unknown and must be filled in.

## Who we are

Stamina is run by [controller name and legal form], [address], Greece. Contact for anything about your data: [contact email].

## What we collect and why

| Data | Why | Basis |
|---|---|---|
| Sign-in email address | Your account, the reminder and inactivity emails | Contract |
| Profile: age, country, sport, schedule, equipment, goal | Plan your training | Contract |
| Screening answers (ten yes/no questions, body areas), weight, height, sex, allergens, dislikes, water, meals, check-ins, sessions, activities | Plan training and food safely and adapt it | Explicit consent (health data, Art. 9(2)(a)) |
| Feedback and invite codes you send or issue | Run the beta | Legitimate interest |
| Push subscription (this device) | Daily Check-in reminder, if you turn it on | Consent |

You can withdraw the health-data consent at any time in Settings. Processing of health data then stops; you can still export and delete your data.

## How we protect it

Screening answers are encrypted in the database. Health data stays out of logs, error reports, analytics and AI prompts. Access is limited to you by row-level security.

## Who processes it for us

[Verify each against the processor register before publishing.]

- **Neon** (database and sign-in). [region]
- **Cloudflare** (hosting, Workers, and Workers AI, the AI provider that picks exercises and writes meal ideas from IDs, never from your health answers). [region]
- **Sentry**, EU region (error reports without messages or health data).
- **Brevo** (reminder and inactivity emails; fixed text with no health data).
- **Backblaze B2**, EU Central (encrypted nightly backups; we encrypt before upload, so they hold only ciphertext). [only once ticket 24 is live]

## How long we keep it

Until you delete your account. An account unused for 24 months is deleted after a 30-day warning email. Deleted data leaves backups within 30 days.

## Your rights

Access and export (one tap in Settings: JSON, plus CSV of your logs), correction, deletion (one tap, immediate), withdrawing consent, restriction and objection, and complaint to the Hellenic Data Protection Authority (dpa.gr). The sign-in account at Neon Auth is removed on request to [contact email].

## Wellness, not medical

Stamina gives general fitness and nutrition guidance. It is not a medical device and does not diagnose or treat.

## Changes

We tell you in the app when this notice changes. Version: [version], [date].

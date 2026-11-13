# Beta metrics and the daily digest

How the free invite-only beta is measured (ticket 21, definitions from the "Success metrics" decision in `.scratch/mvp-plan/issues/14-metrics-and-gtm.md`): SQL views over Stamina's own Postgres, and a daily email to Vang built from them. No third-party analytics and no SDK; the email carries aggregates only (no person identifiers, no health data). Targets are hypotheses, not benchmarks.

## Definitions

All days are **UTC calendar days**; "today" is the database clock's UTC day. Windows only count once they are **over**: a person joins a denominator after the last day of the window, so nobody is counted as failed early.

- **Day 1** of a person is the day their `profile.created_at` falls on; day N = day 1 + (N - 1).
- **Onboarded**: has a `profile` row.
- **Activity signal** of a day: a `session_log` finished that day, an `activity` on that `date`, or a `checkin` on that `date`.
- **Active person**: onboarded and has at least one activity signal, ever.
- **Week 4** of a person is days 22 to 28 (also what the week-4 prompt uses).

| Metric                | View                         | Definition (percentages are 0 to 100, `NULL` when the denominator is empty)                                                                                                                                                                                                                      | Target (hypothesis)  |
| --------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| Activation            | `beta_activation`            | Onboarded people whose first Session was logged on days 1 to 7, over onboarded people whose day 7 is before today. A Check-in or an Activity is not a Session.                                                                                                                                  | 60 % or more         |
| Week-1 retention      | `beta_retention`             | Onboarded people with an activity signal on days 8 to 14, over onboarded people whose day 14 is before today.                                                                                                                                                                                   |                      |
| Week-4 retention      | `beta_retention`             | The same on days 22 to 28, over onboarded people whose day 28 is before today.                                                                                                                                                                                                                  | 40 % or more (gate)  |
| Adherence             | `beta_adherence`             | Sessions done over Sessions planned per active user-week, then the mean over user-weeks (each user-week weighs the same). Planned = `session` rows of the current revision (no other row supersedes them); done = a planned Session with a `session_log`. A user-week is 7 days from day 1 (week 0 is days 1 to 7), holds the Sessions dated in it and counts once its last day is before today. | 60 % or more         |
| Check-in rate         | `beta_checkin_rate`          | Days with a Check-in over days, pooled over active people. Each person counts the days from day 1 up to yesterday, capped to the last 28 days (at most today - 28 to yesterday); someone whose day 1 is today has no day yet.                                                                      | 50 % or more         |
| Adaptation acceptance | `beta_adaptation_acceptance` | Accepted over shown suggestions. Shown = every `adaptation` row (stored when the rules raise it, shown at once), so a pending one counts as shown and not accepted.                                                                                                                              | 50 % or more         |
| Meal Log rate         | `beta_meal_log_rate`         | Meal slots logged `ate` or `something-else`, over suggested slots, Nutrition users only (`meals_per_day` set). Suggested slots are not stored, so a day counts once the person tapped at least one slot and then has `meals_per_day` slots; today is left out; the latest tap per slot wins. | tracked              |
| Would pay             | `beta_would_pay`             | `week4` answers with `would_pay = true`, and all `week4` answers.                                                                                                                                                                                                                                | 30 yes or more (gate) |
| NPS                   | `beta_nps`                   | `round(100 * (promoters - detractors) / answers)` over the `week4` answers; promoters 9 and 10, detractors 0 to 6; `NULL` with no answer.                                                                                                                                                       | 30 or more           |

Each view answers **one row** of counts and percentages (the counts are the denominators the digest prints). `beta_digest` joins them with the numbers the email needs:

- `signups_24h` and `signups_total`: profiles created in the last 24 hours and ever;
- `checkins_24h`: Check-ins submitted in the last 24 hours;
- `active_people_7d`: onboarded people with an activity signal on today or the 6 days before;
- `ai_cost_usd`: all `llm_call` cost to date (the column is whole millionths of a US dollar). The email shows it in US dollars (`$12.34`), unconverted.

The views are in migration `0019_beta_metrics.sql`, plain views (not `security_invoker`): they run as the owner and read every row, so they are **operator-only**. `stamina_app` and `PUBLIC` have no privilege on them, and no column of any view is person-level. They are SQL only (not in `schema.ts`). Tests: `apps/api/test/beta-metrics.test.ts` (every definition and window boundary, through real Postgres; the views read the database clock, so the test dates its fixtures from the real today).

Read one by hand with the production owner connection: `psql "$PROD_DATABASE_URL" -c 'select * from beta_digest'` (`\x` for one column per line).

## The daily digest

`.github/workflows/digest.yml` runs at 06:15 UTC every day and on demand. It runs in GitHub Actions, not in the Worker, because it needs the run history of the backup and restore-test workflows. Three scripts in `scripts/ops/`, piped:

1. `digest-collect.sh`: `select row_to_json(d) from beta_digest d` (a read-only session on `PROD_DATABASE_URL`), plus `gh run list` for `backup.yml` and `restore-test.yml`. One JSON document out. A workflow that never ran, or whose runs were all skipped (backup bucket not set up yet), is `null`, rendered as `not run yet`, never an error.
2. `digest-render.mjs`: pure, JSON in, `{ subject, text }` out. Percentages with one decimal, AI cost in US dollars with two, `n/a` for a missing value. A backup that failed or is older than 36 hours, or a restore test that failed or is older than 40 days, is marked `ATTENTION` in the body and in the subject.
3. `digest-send.sh`: one plain-text email through Brevo's transactional API (`POST https://api.brevo.com/v3/smtp/email`, header `api-key`), the account the reminder emails use. The key never appears in output.

Any failing step fails the run and GitHub emails Vang. Scheduled runs are skipped while the `DIGEST_EMAIL` variable is empty; a manual run without it fails loudly.

### Set up (once)

| Kind     | Name                | Value                                                                                      |
| -------- | ------------------- | ------------------------------------------------------------------------------------------ |
| variable | `DIGEST_EMAIL`      | where the digest goes                                                                      |
| variable | `SENDER_EMAIL`      | the verified Brevo sender (`scripts/ops/brevo-setup.sh` verifies it; Brevo mails the link) |
| secret   | `BREVO_API_KEY`     | Brevo > SMTP & API > API keys                                                              |
| secret   | `PROD_DATABASE_URL` | already set for the backup: Neon `main` **direct** connection string                       |

```bash
gh variable set DIGEST_EMAIL --body 'you@example.com'
gh variable set SENDER_EMAIL --body 'hello@example.com'
gh secret set BREVO_API_KEY
```

Migration `0019` must be applied to production first (the release workflow runs it); the first digest after that has `n/a` everywhere there is no data yet.

### Run it by hand

```bash
gh workflow run digest.yml
gh run watch
```

The job summary shows the same text as the email. Until ticket 24 (the backup bucket and the backup) is done, the backup and restore-test lines read `not run yet`; that is expected and does not raise `ATTENTION`.

## Meal Log rate is an upper bound

The rate counts only days on which the person tapped at least one meal slot. Suggested slots are not stored, and the profile has no Meals setup date (only `created_at` / `updated_at`) that could widen the denominator to days with no tap. Days where someone ignored Meals entirely are therefore missing, so the figure is an upper bound of the true rate.

## Window constants

Days 22..28 and the 28-day cap are repeated in migration `0019_beta_metrics.sql` and in `@stamina/domain` config (`WEEK4_PROMPT_FIRST_DAY`, `WEEK4_PROMPT_LAST_DAY`). They must change together, and changing them needs a new migration.

## Reading it

The two charging gates are week-4 retention (40 % or more) and 30 "would pay" yes answers, evaluated around weeks 12 to 14. A metric prints `n/a` while nobody is eligible for it yet (for example week-4 retention in the first four weeks), and the count in brackets is how many people or days it rests on: read a percentage with a handful of people as an anecdote.

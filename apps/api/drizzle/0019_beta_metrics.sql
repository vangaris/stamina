-- Beta metrics (ticket 21): plain SQL views the daily digest reads (`docs/beta-metrics.md`).
--
-- Operator only: these views are NOT `security_invoker`, so they run as the owner and read every
-- row; `stamina_app` is explicitly denied each one (see the REVOKEs at the end). Every view answers
-- with ONE row of aggregates: counts, and percentages (0..100) that are NULL, never 0, when their
-- denominator is empty. No person-level column leaves a view; person-level CTEs stay inside it.
-- Views are SQL only (not in `schema.ts`) and read-only, so they are replaced by a later migration.
--
-- Shared definitions (all days are UTC calendar days; "today" is the database clock's UTC day):
--   * Day 1 of a person = the day their `profile.created_at` falls on; day N = day 1 + (N - 1).
--   * Onboarded = has a `profile` row.
--   * Activity signal of a day = a `session_log` finished that day (`finished_at`), an `activity` on
--     that `date`, or a `checkin` on that `date`. (The `date` is the person's own calendar day.)
--   * Active person = onboarded and has at least one activity signal on any day.
--   * A window only counts once it is over: a person joins a denominator only after their last day
--     of the window is before today, so nobody is counted as failed early.

-- Activation: onboarded AND first Session logged within 7 days (days 1..7).
-- Denominator: onboarded people whose day 7 is before today (day 7 has fully passed).
CREATE VIEW "beta_activation" AS
WITH utc_today AS (
  SELECT (now() AT TIME ZONE 'utc')::date AS day
),
person AS (
  SELECT
    (p.created_at AT TIME ZONE 'utc')::date AS day1,
    EXISTS (
      SELECT 1 FROM "session_log" l
      WHERE l.user_id = p.user_id
        AND (l.finished_at AT TIME ZONE 'utc')::date <= (p.created_at AT TIME ZONE 'utc')::date + 6
    ) AS activated
  FROM "profile" p
),
counted AS (
  SELECT
    count(*) FILTER (WHERE person.day1 + 6 < utc_today.day) AS eligible_people,
    count(*) FILTER (WHERE person.day1 + 6 < utc_today.day AND person.activated) AS activated_people
  FROM person CROSS JOIN utc_today
)
SELECT
  eligible_people,
  activated_people,
  100.0 * activated_people / NULLIF(eligible_people, 0) AS activation_pct
FROM counted;--> statement-breakpoint

-- Week-1 and week-4 retention: logged a Session, Check-in or Activity (an activity signal) on
-- days 8..14 (week 1) or days 22..28 (week 4), among onboarded people.
-- Denominators: onboarded people whose day 14 (week 1) or day 28 (week 4) is before today.
CREATE VIEW "beta_retention" AS
WITH utc_today AS (
  SELECT (now() AT TIME ZONE 'utc')::date AS day
),
signal AS (
  SELECT user_id, (finished_at AT TIME ZONE 'utc')::date AS day FROM "session_log"
  UNION ALL SELECT user_id, date FROM "activity"
  UNION ALL SELECT user_id, date FROM "checkin"
),
person AS (
  SELECT
    p.user_id,
    (p.created_at AT TIME ZONE 'utc')::date AS day1
  FROM "profile" p
),
flagged AS (
  SELECT
    person.day1,
    EXISTS (
      SELECT 1 FROM signal s
      WHERE s.user_id = person.user_id AND s.day BETWEEN person.day1 + 7 AND person.day1 + 13
    ) AS in_week1,
    EXISTS (
      SELECT 1 FROM signal s
      WHERE s.user_id = person.user_id AND s.day BETWEEN person.day1 + 21 AND person.day1 + 27
    ) AS in_week4
  FROM person
),
counted AS (
  SELECT
    count(*) FILTER (WHERE flagged.day1 + 13 < utc_today.day) AS w1_eligible_people,
    count(*) FILTER (WHERE flagged.day1 + 13 < utc_today.day AND flagged.in_week1) AS w1_retained_people,
    count(*) FILTER (WHERE flagged.day1 + 27 < utc_today.day) AS w4_eligible_people,
    count(*) FILTER (WHERE flagged.day1 + 27 < utc_today.day AND flagged.in_week4) AS w4_retained_people
  FROM flagged CROSS JOIN utc_today
)
SELECT
  w1_eligible_people,
  w1_retained_people,
  100.0 * w1_retained_people / NULLIF(w1_eligible_people, 0) AS w1_retention_pct,
  w4_eligible_people,
  w4_retained_people,
  100.0 * w4_retained_people / NULLIF(w4_eligible_people, 0) AS w4_retention_pct
FROM counted;--> statement-breakpoint

-- Adherence: Sessions done / Sessions planned per active user-week, then the mean over user-weeks
-- (every user-week weighs the same, whatever its size), as a percentage.
--   * Planned = the `session` rows of the CURRENT revision: a row that no other row supersedes
--     (revisions replace unfinished Sessions, so a replaced row is never counted).
--   * Done = a planned Session that has a `session_log` row.
--   * A user-week is 7 days counted from the person's day 1 (week 0 = days 1..7) and holds the
--     Sessions whose `date` falls in it. It counts only once fully passed (its last day is before
--     today) and only for active people.
CREATE VIEW "beta_adherence" AS
WITH utc_today AS (
  SELECT (now() AT TIME ZONE 'utc')::date AS day
),
signal AS (
  SELECT user_id FROM "session_log"
  UNION ALL SELECT user_id FROM "activity"
  UNION ALL SELECT user_id FROM "checkin"
),
active_person AS (
  SELECT
    p.user_id,
    (p.created_at AT TIME ZONE 'utc')::date AS day1
  FROM "profile" p
  WHERE EXISTS (SELECT 1 FROM signal s WHERE s.user_id = p.user_id)
),
current_session AS (
  SELECT s.id, s.user_id, s.date
  FROM "session" s
  WHERE NOT EXISTS (SELECT 1 FROM "session" newer WHERE newer.supersedes_id = s.id)
),
user_week AS (
  SELECT
    a.user_id,
    floor((c.date - a.day1)::numeric / 7)::int AS week_index,
    a.day1,
    count(*) AS planned,
    count(l.id) AS done
  FROM current_session c
  JOIN active_person a ON a.user_id = c.user_id
  LEFT JOIN "session_log" l ON l.session_id = c.id
  GROUP BY a.user_id, a.day1, floor((c.date - a.day1)::numeric / 7)::int
),
passed AS (
  SELECT user_week.done, user_week.planned
  FROM user_week CROSS JOIN utc_today
  WHERE user_week.day1 + 7 * (user_week.week_index + 1) - 1 < utc_today.day
)
SELECT
  count(*) AS user_weeks,
  avg(100.0 * done / planned) AS adherence_pct
FROM passed;--> statement-breakpoint

-- Check-in rate: the share of days with a Check-in among active people, pooled over person-days.
-- Each active person counts the days from their day 1 up to YESTERDAY, capped to the last 28 days
-- (the window is at most [today - 28, today - 1]); a person whose day 1 is today has no days yet.
-- Rate = days with a Check-in / days, over everyone.
CREATE VIEW "beta_checkin_rate" AS
WITH utc_today AS (
  SELECT (now() AT TIME ZONE 'utc')::date AS day
),
signal AS (
  SELECT user_id FROM "session_log"
  UNION ALL SELECT user_id FROM "activity"
  UNION ALL SELECT user_id FROM "checkin"
),
person_window AS (
  SELECT
    p.user_id,
    greatest((p.created_at AT TIME ZONE 'utc')::date, utc_today.day - 28) AS first_day,
    utc_today.day - 1 AS last_day
  FROM "profile" p CROSS JOIN utc_today
  WHERE EXISTS (SELECT 1 FROM signal s WHERE s.user_id = p.user_id)
),
person_days AS (
  SELECT
    w.last_day - w.first_day + 1 AS days,
    (
      SELECT count(DISTINCT c.date) FROM "checkin" c
      WHERE c.user_id = w.user_id AND c.date BETWEEN w.first_day AND w.last_day
    ) AS checkin_days
  FROM person_window w
  WHERE w.last_day >= w.first_day
),
counted AS (
  SELECT
    count(*) AS people,
    coalesce(sum(days), 0) AS person_days,
    coalesce(sum(checkin_days), 0) AS checkin_days
  FROM person_days
)
SELECT
  people,
  person_days,
  checkin_days,
  100.0 * checkin_days / NULLIF(person_days, 0) AS checkin_rate_pct
FROM counted;--> statement-breakpoint

-- Adaptation acceptance: accepted / shown suggestions, as a percentage. Shown = every `adaptation`
-- row (a suggestion is stored when the rules raise it and shown at once), so a suggestion still
-- pending counts as shown and not accepted. Accepted = its `adaptation_decision` is 'accepted'.
CREATE VIEW "beta_adaptation_acceptance" AS
WITH counted AS (
  SELECT
    count(*) AS shown_suggestions,
    count(d.adaptation_id) FILTER (WHERE d.decision = 'accepted') AS accepted_suggestions,
    count(d.adaptation_id) FILTER (WHERE d.decision = 'declined') AS declined_suggestions
  FROM "adaptation" a
  LEFT JOIN "adaptation_decision" d ON d.adaptation_id = a.id
)
SELECT
  shown_suggestions,
  accepted_suggestions,
  declined_suggestions,
  100.0 * accepted_suggestions / NULLIF(shown_suggestions, 0) AS adaptation_acceptance_pct
FROM counted;--> statement-breakpoint

-- Meal Log rate (Nutrition users only: a `profile` with `meals_per_day` set): meal slots logged
-- `ate` or `something-else` / meal slots suggested, as a percentage. The suggested slots are not
-- stored (the rules recompute them), so the denominator comes from the Log itself: a day counts
-- once the person has tapped at least one slot (a `meal_log` row) and then has `meals_per_day`
-- suggested slots; days a person never tapped are unknown and left out, and so is today (not over).
-- Changing your mind adds a row: per (person, day, slot) the latest row wins; `skipped` is not
-- logged; slots at or above the person's `meals_per_day` are ignored.
CREATE VIEW "beta_meal_log_rate" AS
WITH utc_today AS (
  SELECT (now() AT TIME ZONE 'utc')::date AS day
),
nutrition_person AS (
  SELECT user_id, meals_per_day FROM "profile" WHERE meals_per_day IS NOT NULL
),
latest AS (
  SELECT DISTINCT ON (m.user_id, m.date, m.slot_index)
    m.user_id, m.date, m.slot_index, m.status, n.meals_per_day
  FROM "meal_log" m
  JOIN nutrition_person n ON n.user_id = m.user_id
  CROSS JOIN utc_today
  WHERE m.slot_index < n.meals_per_day AND m.date < utc_today.day
  ORDER BY m.user_id, m.date, m.slot_index, m.created_at DESC, m.id DESC
),
logged AS (
  SELECT count(*) FILTER (WHERE status IN ('ate', 'something-else')) AS logged_slots FROM latest
),
suggested AS (
  SELECT coalesce(sum(meals_per_day), 0) AS suggested_slots
  FROM (SELECT DISTINCT user_id, date, meals_per_day FROM latest) days
)
SELECT
  logged_slots,
  suggested_slots,
  100.0 * logged_slots / NULLIF(suggested_slots, 0) AS meal_log_rate_pct
FROM logged CROSS JOIN suggested;--> statement-breakpoint

-- "Would pay": the `week4` answers with `would_pay = true`, and all `week4` answers. One row per
-- person at most (the unique index), so rows are people.
CREATE VIEW "beta_would_pay" AS
SELECT
  count(*) FILTER (WHERE would_pay) AS would_pay_yes,
  count(*) AS would_pay_answers
FROM "feedback"
WHERE kind = 'week4';--> statement-breakpoint

-- NPS from the `week4` answers: round(100 * (promoters - detractors) / answers), promoters 9..10,
-- detractors 0..6, passives 7..8; NULL with no answers.
CREATE VIEW "beta_nps" AS
WITH counted AS (
  SELECT
    count(*) FILTER (WHERE nps >= 9) AS promoters,
    count(*) FILTER (WHERE nps BETWEEN 7 AND 8) AS passives,
    count(*) FILTER (WHERE nps <= 6) AS detractors,
    count(*) AS answers
  FROM "feedback"
  WHERE kind = 'week4'
)
SELECT
  promoters,
  passives,
  detractors,
  answers AS nps_answers,
  round(100.0 * (promoters - detractors) / NULLIF(answers, 0)) AS nps
FROM counted;--> statement-breakpoint

-- The daily digest: one row with every number the email needs.
--   * signups_24h / signups_total: `profile` rows created in the last 24 hours / ever.
--   * checkins_24h: `checkin` rows submitted in the last 24 hours.
--   * active_people_7d: active people with an activity signal on the last 7 UTC days (today and the 6 before).
--   * ai_cost_usd: all `llm_call` cost to date; the column is whole millionths of a US dollar.
--   * the metrics above, each with its own counts (see the views).
CREATE VIEW "beta_digest" AS
WITH signal AS (
  SELECT user_id, (finished_at AT TIME ZONE 'utc')::date AS day FROM "session_log"
  UNION ALL SELECT user_id, date FROM "activity"
  UNION ALL SELECT user_id, date FROM "checkin"
)
SELECT
  (SELECT count(*) FROM "profile" WHERE created_at > now() - interval '24 hours') AS signups_24h,
  (SELECT count(*) FROM "profile") AS signups_total,
  (SELECT count(*) FROM "checkin" WHERE submitted_at > now() - interval '24 hours') AS checkins_24h,
  (
    SELECT count(DISTINCT s.user_id)
    FROM signal s
    WHERE s.day >= (now() AT TIME ZONE 'utc')::date - 6
      AND EXISTS (SELECT 1 FROM "profile" p WHERE p.user_id = s.user_id)
  ) AS active_people_7d,
  (SELECT coalesce(sum(cost_micro_usd), 0) / 1000000.0 FROM "llm_call") AS ai_cost_usd,
  activation.eligible_people AS activation_eligible_people,
  activation.activation_pct,
  retention.w1_eligible_people,
  retention.w1_retention_pct,
  retention.w4_eligible_people,
  retention.w4_retention_pct,
  adherence.user_weeks AS adherence_user_weeks,
  adherence.adherence_pct,
  checkin_rate.person_days AS checkin_person_days,
  checkin_rate.checkin_rate_pct,
  acceptance.shown_suggestions AS adaptation_shown,
  acceptance.adaptation_acceptance_pct,
  meal_log_rate.suggested_slots AS meal_suggested_slots,
  meal_log_rate.meal_log_rate_pct,
  would_pay.would_pay_yes,
  would_pay.would_pay_answers,
  nps.nps,
  nps.nps_answers
FROM "beta_activation" activation
CROSS JOIN "beta_retention" retention
CROSS JOIN "beta_adherence" adherence
CROSS JOIN "beta_checkin_rate" checkin_rate
CROSS JOIN "beta_adaptation_acceptance" acceptance
CROSS JOIN "beta_meal_log_rate" meal_log_rate
CROSS JOIN "beta_would_pay" would_pay
CROSS JOIN "beta_nps" nps;--> statement-breakpoint

-- The app role never reads a metric (they read every person's rows).
REVOKE ALL ON "beta_activation" FROM stamina_app, PUBLIC;--> statement-breakpoint
REVOKE ALL ON "beta_retention" FROM stamina_app, PUBLIC;--> statement-breakpoint
REVOKE ALL ON "beta_adherence" FROM stamina_app, PUBLIC;--> statement-breakpoint
REVOKE ALL ON "beta_checkin_rate" FROM stamina_app, PUBLIC;--> statement-breakpoint
REVOKE ALL ON "beta_adaptation_acceptance" FROM stamina_app, PUBLIC;--> statement-breakpoint
REVOKE ALL ON "beta_meal_log_rate" FROM stamina_app, PUBLIC;--> statement-breakpoint
REVOKE ALL ON "beta_would_pay" FROM stamina_app, PUBLIC;--> statement-breakpoint
REVOKE ALL ON "beta_nps" FROM stamina_app, PUBLIC;--> statement-breakpoint
REVOKE ALL ON "beta_digest" FROM stamina_app, PUBLIC;

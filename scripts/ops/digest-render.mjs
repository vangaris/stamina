#!/usr/bin/env node
// Renders the daily beta digest: the JSON document of digest-collect.sh on stdin, a JSON object
// `{ "subject": ..., "text": ... }` (plain-text email) on stdout, which digest-send.sh sends.
//
//   scripts/ops/digest-collect.sh | scripts/ops/digest-render.mjs | scripts/ops/digest-send.sh
//
// Pure: no network, no clock (the document carries `generatedAt`), no environment. Aggregates only:
// the email holds no health data and no person identifiers. Metric definitions: docs/beta-metrics.md.
import { pathToFileURL } from 'node:url';

/** A backup older than this, or a failed one, needs attention. */
export const BACKUP_MAX_AGE_HOURS = 36;
/** A restore test older than this, or a failed one, needs attention (it runs monthly). */
export const RESTORE_TEST_MAX_AGE_DAYS = 40;
/**
 * `llm_call` stores US dollars. The digest shows euros at 1:1, which overstates the cost: the safe
 * side for a spend watch, and no exchange-rate source to depend on.
 */
const EUR_PER_USD = 1;
const NOT_APPLICABLE = 'n/a';
const NOT_RUN_YET = 'not run yet';
const MS_PER_HOUR = 3_600_000;

const toNumber = (value) => (value === null || value === undefined ? null : Number(value));
const percent = (value) =>
  toNumber(value) === null ? NOT_APPLICABLE : `${toNumber(value).toFixed(1)} %`;
const whole = (value) =>
  toNumber(value) === null ? NOT_APPLICABLE : String(Math.round(toNumber(value)));
const euros = (usd) => `€${(toNumber(usd) * EUR_PER_USD).toFixed(2)}`;
const utcStamp = (iso) => `${new Date(iso).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
const utcDay = (iso) => new Date(iso).toISOString().slice(0, 10);

/**
 * One workflow's last run as a line, and the reasons it needs attention. `run` is null when the
 * workflow never ran (R2 not set up yet, ticket 24): that is a state, not a problem.
 */
function describeRun(label, run, now, maxAgeHours, failedReason, staleReason) {
  if (run === null || run === undefined) return { line: `${label}: ${NOT_RUN_YET}`, attention: [] };
  const attention = [];
  const ageHours = (now - new Date(run.createdAt).getTime()) / MS_PER_HOUR;
  let state;
  if (run.status !== 'completed') {
    state = `${run.status} since ${utcStamp(run.createdAt)}`;
  } else {
    state = `${run.conclusion}, ${utcStamp(run.createdAt)}`;
    if (run.conclusion !== 'success') {
      attention.push({
        short: failedReason,
        detail: `${failedReason} (${run.conclusion}): ${run.url}`,
      });
    }
  }
  if (ageHours > maxAgeHours) {
    attention.push({
      short: staleReason,
      detail: `${staleReason}: last run ${utcStamp(run.createdAt)}`,
    });
  }
  const flag = attention.length > 0 ? 'ATTENTION ' : '';
  return { line: `${flag}${label}: ${state}`, attention };
}

/** The subject and plain-text body of the digest for one collected document. */
export function renderDigest({ generatedAt, beta, backup, restoreTest }) {
  const now = new Date(generatedAt).getTime();
  if (Number.isNaN(now)) throw new Error('digest-render: generatedAt is not a timestamp');
  const b = beta;

  const backupResult = describeRun(
    'Backup',
    backup,
    now,
    BACKUP_MAX_AGE_HOURS,
    'Backup failed',
    'Backup too old',
  );
  const restoreResult = describeRun(
    'Restore test',
    restoreTest,
    now,
    RESTORE_TEST_MAX_AGE_DAYS * 24,
    'Restore test failed',
    'Restore test too old',
  );
  const attention = [...backupResult.attention, ...restoreResult.attention];

  const day = utcDay(generatedAt);
  const subject =
    attention.length === 0
      ? `Stamina beta digest ${day}`
      : `ATTENTION Stamina beta digest ${day}: ${attention.map(({ short }) => short).join(', ')}`;

  const lines = [`Stamina beta digest, ${day} (UTC)`, ''];
  if (attention.length > 0) {
    lines.push('ATTENTION', ...attention.map(({ detail }) => `- ${detail}`), '');
  }
  lines.push(
    'Last 24 hours',
    `- Sign-ups: ${b.signups_24h} (${b.signups_total} in total)`,
    `- Check-ins: ${b.checkins_24h}`,
    `- Active people, last 7 days: ${b.active_people_7d}`,
    '',
    'Metrics',
    `- Activation: ${percent(b.activation_pct)} (${b.activation_eligible_people} people)`,
    `- Week-1 retention: ${percent(b.w1_retention_pct)} (${b.w1_eligible_people} people)`,
    `- Week-4 retention: ${percent(b.w4_retention_pct)} (${b.w4_eligible_people} people)`,
    `- Adherence: ${percent(b.adherence_pct)} (${b.adherence_user_weeks} user-weeks)`,
    `- Check-in rate: ${percent(b.checkin_rate_pct)} (${b.checkin_person_days} person-days)`,
    `- Adaptation acceptance: ${percent(b.adaptation_acceptance_pct)} (${b.adaptation_shown} shown)`,
    `- Meal Log rate: ${percent(b.meal_log_rate_pct)} (${b.meal_suggested_slots} slots)`,
    `- Would pay: ${b.would_pay_yes} yes of ${b.would_pay_answers} answers`,
    `- NPS: ${whole(b.nps)} (${b.nps_answers} answers)`,
    '',
    `AI cost to date: ${euros(b.ai_cost_usd)}`,
    '',
    'Operations',
    `- ${backupResult.line}`,
    `- ${restoreResult.line}`,
    '',
  );
  return { subject, text: lines.join('\n') };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let input = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) input += chunk;
  process.stdout.write(`${JSON.stringify(renderDigest(JSON.parse(input)))}\n`);
}

import { resolveLocale } from '@stamina/i18n';
import { and, eq, isNull, lt } from 'drizzle-orm';
import { appUser, profile } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { EmailOutcome } from '../reminders/index.ts';
import { buildInactivityWarning } from './build-inactivity-warning.ts';
import { inactivityCutoffs } from './inactivity-cutoffs.ts';
import { logInactivityError } from './log-inactivity-error.ts';
import type { InactivitySweepDeps, InactivitySweepResult, WarningCandidate } from './types.ts';

type WarnCounts = Pick<InactivitySweepResult, 'warned' | 'noAddress' | 'failed'>;

/**
 * Emails every account that has been inactive long enough and has not been warned, and stamps
 * `inactivity_warned_at` only once the send succeeded, so a failure is retried by the next run.
 * No sign-in address means no warning and no stamp; no email channel means every candidate counts
 * as failed. One account's failure never stops the rest. Runs on the owner connection.
 */
export async function warnInactiveAccounts(
  db: Db,
  { emailSource, emailSender, now, webOrigin }: InactivitySweepDeps,
): Promise<WarnCounts> {
  const { warnBefore, deletionDate } = inactivityCutoffs(now);
  const due = await db
    .select({ userId: appUser.id, locale: profile.locale })
    .from(appUser)
    .leftJoin(profile, eq(profile.userId, appUser.id))
    .where(and(isNull(appUser.inactivityWarnedAt), lt(appUser.lastActiveAt, warnBefore)));
  const candidates: WarningCandidate[] = due.map(({ userId, locale }) => ({
    userId,
    locale: resolveLocale(locale === null ? [] : [locale]),
  }));

  const counts: WarnCounts = { warned: 0, noAddress: 0, failed: 0 };
  if (candidates.length === 0) return counts;
  if (!emailSender.available) return { ...counts, failed: candidates.length };

  const addresses = await emailSource.emailsOf(candidates.map((candidate) => candidate.userId));
  for (const { userId, locale } of candidates) {
    const to = addresses.get(userId);
    if (to === undefined) {
      counts.noAddress += 1;
      continue;
    }
    try {
      const { subject, text } = buildInactivityWarning(locale, deletionDate, webOrigin);
      const outcome = await emailSender.send({ to, subject, text });
      if (outcome !== EmailOutcome.Sent) {
        counts.failed += 1;
        continue;
      }
      // Only while still due: a person who came back since the read is left alone.
      await db
        .update(appUser)
        .set({ inactivityWarnedAt: now })
        .where(
          and(
            eq(appUser.id, userId),
            isNull(appUser.inactivityWarnedAt),
            lt(appUser.lastActiveAt, warnBefore),
          ),
        );
      counts.warned += 1;
    } catch (error) {
      logInactivityError(error);
      counts.failed += 1;
    }
  }
  return counts;
}

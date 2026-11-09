import { resolveLocale } from '@stamina/i18n';
import { and, eq, isNotNull, not } from 'drizzle-orm';
import { profile, reminder } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { healthConsentWithdrawn } from '../safety/health-consent-withdrawn.ts';
import type { ScheduledReminder } from './types.ts';

/**
 * Every enabled reminder with the language of its owner's profile (English without one), except
 * those of people who withdrew the health-data consent (the Check-in it asks for is health data).
 * Runs on
 * the owner connection, which sees every person's row: only the sender run does that.
 */
export async function readScheduledReminders(db: Db): Promise<ScheduledReminder[]> {
  const rows = await db
    .select({ row: reminder, locale: profile.locale })
    .from(reminder)
    .leftJoin(profile, eq(profile.userId, reminder.userId))
    .where(
      and(
        eq(reminder.enabled, true),
        isNotNull(reminder.localTime),
        isNotNull(reminder.timeZone),
        not(healthConsentWithdrawn(reminder.userId)),
      ),
    );
  return rows.flatMap(({ row, locale }) => {
    if (row.localTime === null || row.timeZone === null) return [];
    const hasDevice = row.pushEndpoint !== null && row.pushP256dh !== null && row.pushAuth !== null;
    return [
      {
        userId: row.userId,
        localTime: row.localTime,
        timeZone: row.timeZone,
        email: row.email,
        subscription: hasDevice
          ? { endpoint: row.pushEndpoint!, p256dh: row.pushP256dh!, auth: row.pushAuth! }
          : null,
        lastSentOn: row.lastSentOn,
        locale: resolveLocale(locale === null ? [] : [locale]),
      },
    ];
  });
}

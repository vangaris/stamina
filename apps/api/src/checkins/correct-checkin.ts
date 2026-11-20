import {
  CorrectCheckinRejection,
  RecordStatus,
  type CorrectCheckinResult,
  type SubmitCheckin,
} from '@stamina/contracts';
import { CHECKIN_CORRECTION_DAYS, daysBetween } from '@stamina/domain';
import { and, eq } from 'drizzle-orm';
import { refreshAdaptations } from '../adaptations/index.ts';
import { lockUser } from '../db/lock-user.ts';
import { checkin } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { CheckinIdTakenError } from './checkin-id-taken-error.ts';
import { toCheckin } from './to-checkin.ts';

/**
 * Corrects the user's Check-in for a day: stores a newer Check-in for it (the older one stays;
 * the latest of a day is the one that counts). Needs a Check-in for that day already
 * (`NoCheckin`) and the day within `CHECKIN_CORRECTION_DAYS` days of today (`TooOld`, and a day
 * in the future is out of range the same way). A replay of an id the user already has returns it
 * with `recorded: false`; an id that belongs to another person throws `CheckinIdTakenError`.
 * Then the Adaptation rules run at `now` in the same transaction, so a suggestion built on the
 * old answers stops showing and a poor corrected day can raise a new one. Runs under `lockUser`.
 */
export async function correctCheckin(
  db: Db,
  userId: string,
  entry: SubmitCheckin,
  now: Date,
): Promise<CorrectCheckinResult> {
  const today = now.toISOString().slice(0, 10);
  return withUser(db, userId, async (tx): Promise<CorrectCheckinResult> => {
    await lockUser(tx, userId);

    const [replay] = await tx.select().from(checkin).where(eq(checkin.id, entry.id));
    if (replay !== undefined) {
      return { status: RecordStatus.Saved, recorded: false, checkin: toCheckin(replay) };
    }
    const age = daysBetween(entry.date, today);
    if (age < 0 || age > CHECKIN_CORRECTION_DAYS) {
      return { status: RecordStatus.Rejected, reason: CorrectCheckinRejection.TooOld };
    }
    const [existing] = await tx
      .select({ id: checkin.id })
      .from(checkin)
      .where(and(eq(checkin.userId, userId), eq(checkin.date, entry.date)))
      .limit(1);
    if (existing === undefined) {
      return { status: RecordStatus.Rejected, reason: CorrectCheckinRejection.NoCheckin };
    }

    const [stored] = await tx
      .insert(checkin)
      .values({
        id: entry.id,
        userId,
        date: entry.date,
        sleep: entry.sleep,
        soreness: entry.soreness,
        energy: entry.energy,
      })
      .onConflictDoNothing()
      .returning();
    if (stored === undefined) throw new CheckinIdTakenError();
    await refreshAdaptations(tx, userId, now);
    return { status: RecordStatus.Saved, recorded: true, checkin: toCheckin(stored) };
  });
}

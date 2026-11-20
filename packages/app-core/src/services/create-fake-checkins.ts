import { CHECKIN_CORRECTION_DAYS, daysBetween } from '@stamina/domain';
import {
  CorrectCheckinRejection,
  RecordStatus,
  type Checkin,
  type CorrectCheckinResult,
  type SubmitCheckin,
  type SubmitCheckinResult,
} from '@stamina/contracts';

/**
 * What the fake API remembers of Check-ins, with the server's rules: append-only and idempotent
 * by id (a replay returns the stored one with `recorded: false`); no check on the date. The
 * latest is by day, then by when it was sent.
 */
export function createFakeCheckins() {
  const checkins = new Map<string, Checkin[]>();
  const read = (userId: string) => checkins.get(userId) ?? [];
  return {
    /** Everything submitted by the user, oldest first (the data export). */
    all: read,
    /** Account deletion. */
    forget(userId: string): void {
      checkins.delete(userId);
    },
    submit(userId: string, checkin: SubmitCheckin): SubmitCheckinResult {
      const existing = read(userId).find(({ id }) => id === checkin.id);
      if (existing) return { status: RecordStatus.Saved, recorded: false, checkin: existing };
      const stored: Checkin = { ...checkin, submittedAt: new Date().toISOString() };
      checkins.set(userId, [...read(userId), stored]);
      return { status: RecordStatus.Saved, recorded: true, checkin: stored };
    },
    /** A newer Check-in for a day that has one (the server's rules: not in the future, at most `CHECKIN_CORRECTION_DAYS` days back). */
    correct(userId: string, checkin: SubmitCheckin, today: string): CorrectCheckinResult {
      const existing = read(userId).find(({ id }) => id === checkin.id);
      if (existing) return { status: RecordStatus.Saved, recorded: false, checkin: existing };
      const age = daysBetween(checkin.date, today);
      if (age < 0 || age > CHECKIN_CORRECTION_DAYS) {
        return { status: RecordStatus.Rejected, reason: CorrectCheckinRejection.TooOld };
      }
      if (!read(userId).some(({ date }) => date === checkin.date)) {
        return { status: RecordStatus.Rejected, reason: CorrectCheckinRejection.NoCheckin };
      }
      const stored: Checkin = { ...checkin, submittedAt: new Date().toISOString() };
      checkins.set(userId, [...read(userId), stored]);
      return { status: RecordStatus.Saved, recorded: true, checkin: stored };
    },
    latest(userId: string): Checkin | null {
      return read(userId).reduce<Checkin | null>(
        (latest, next) =>
          latest === null ||
          next.date > latest.date ||
          (next.date === latest.date && next.submittedAt >= latest.submittedAt)
            ? next
            : latest,
        null,
      );
    },
  };
}

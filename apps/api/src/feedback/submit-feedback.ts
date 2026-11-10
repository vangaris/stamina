import { RecordStatus, type RecordFeedbackResult, type SubmitFeedback } from '@stamina/contracts';
import { FeedbackKind } from '@stamina/domain';
import { eq } from 'drizzle-orm';
import { lockUser } from '../db/lock-user.ts';
import { feedback } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { FeedbackIdTakenError } from './feedback-id-taken-error.ts';

/**
 * Stores one note from the feedback button. Replays are safe: an id the person already has
 * answers `recorded: false` and changes nothing. An id that belongs to another person throws
 * `FeedbackIdTakenError` (their row is invisible to this person, so the insert is what tells).
 * The message is stored as given (the contract trims it). Runs under `lockUser`, which also makes
 * sure the person's row exists (the feedback row points at it).
 */
export async function submitFeedback(
  db: Db,
  userId: string,
  entry: SubmitFeedback,
): Promise<RecordFeedbackResult> {
  return withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);
    const [replay] = await tx
      .select({ id: feedback.id })
      .from(feedback)
      .where(eq(feedback.id, entry.id));
    if (replay !== undefined) return { status: RecordStatus.Saved, recorded: false };

    const stored = await tx
      .insert(feedback)
      .values({ id: entry.id, userId, kind: FeedbackKind.Comment, message: entry.message })
      .onConflictDoNothing()
      .returning({ id: feedback.id });
    if (stored.length === 0) throw new FeedbackIdTakenError();
    return { status: RecordStatus.Saved, recorded: true };
  });
}

import { RecordStatus, type AnswerWeek4, type RecordFeedbackResult } from '@stamina/contracts';
import { FeedbackKind } from '@stamina/domain';
import { eq } from 'drizzle-orm';
import { lockUser } from '../db/lock-user.ts';
import { feedback } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { FeedbackIdTakenError } from './feedback-id-taken-error.ts';
import { readWeek4State } from './read-week4-state.ts';
import { Week4AlreadyAnsweredError } from './week4-already-answered-error.ts';
import { Week4ClosedError } from './week4-closed-error.ts';

/**
 * Records the person's one answer to the week-4 prompt. A replay of the answer's own id answers
 * `recorded: false`. Another answer throws `Week4AlreadyAnsweredError`; an answer outside the
 * person's days 22 to 28 throws `Week4ClosedError`; an id that belongs to another person throws
 * `FeedbackIdTakenError`. Runs under `lockUser`, so two tabs answering at once store one.
 */
export async function answerWeek4(
  db: Db,
  userId: string,
  answer: AnswerWeek4,
  now: Date,
): Promise<RecordFeedbackResult> {
  return withUser(db, userId, async (tx) => {
    await lockUser(tx, userId);

    const [replay] = await tx
      .select({ id: feedback.id })
      .from(feedback)
      .where(eq(feedback.id, answer.id));
    if (replay !== undefined) return { status: RecordStatus.Saved, recorded: false };

    const { inWindow, answered } = await readWeek4State(tx, userId, now);
    if (answered) throw new Week4AlreadyAnsweredError();
    if (!inWindow) throw new Week4ClosedError();

    const stored = await tx
      .insert(feedback)
      .values({
        id: answer.id,
        userId,
        kind: FeedbackKind.Week4,
        message: answer.message ?? null,
        wouldPay: answer.wouldPay,
        nps: answer.nps,
      })
      .onConflictDoNothing()
      .returning({ id: feedback.id });
    if (stored.length === 0) throw new FeedbackIdTakenError();
    return { status: RecordStatus.Saved, recorded: true };
  });
}

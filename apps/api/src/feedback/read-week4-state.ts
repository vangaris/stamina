import { isInWeek4Window, FeedbackKind } from '@stamina/domain';
import { and, eq } from 'drizzle-orm';
import { feedback, profile } from '../db/schema.ts';
import type { UserTx } from '../db/types.ts';
import type { Week4State } from './types.ts';

/**
 * Day 1 is the UTC day the person's profile was created (`isInWeek4Window`); someone without a
 * profile is never in the window. Reads the person's own rows, so it runs under `withUser`.
 */
export async function readWeek4State(tx: UserTx, userId: string, now: Date): Promise<Week4State> {
  const [owner] = await tx
    .select({ createdAt: profile.createdAt })
    .from(profile)
    .where(eq(profile.userId, userId));
  const [answer] = await tx
    .select({ id: feedback.id })
    .from(feedback)
    .where(and(eq(feedback.userId, userId), eq(feedback.kind, FeedbackKind.Week4)));
  return {
    inWindow: owner !== undefined && isInWeek4Window(owner.createdAt, now),
    answered: answer !== undefined,
  };
}

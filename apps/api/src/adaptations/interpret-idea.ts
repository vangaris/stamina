import type { TypedIdeaResultView } from '@stamina/contracts';
import { detectHealthWording, IdeaOutcome, matchTypedIdea } from '@stamina/domain';
import type { Db } from '../db/types.ts';
import { readChangeOptions } from './read-change-options.ts';

/**
 * What a typed idea means for one of the user's suggestions: an Option to confirm, keep the plan,
 * pick from the buttons, or the safe reply for pain, injury or illness wording (checked first, so
 * it needs no Options and is answered even when none apply). `null` when the id is not theirs.
 * The text is read and forgotten: not stored, not logged, never sent to the AI.
 */
export async function interpretIdea(
  db: Db,
  userId: string,
  adaptationId: string,
  text: string,
  now: Date,
): Promise<TypedIdeaResultView | null> {
  const options = await readChangeOptions(db, userId, adaptationId, now);
  if (options === null) return null;
  if (detectHealthWording(text)) return { outcome: IdeaOutcome.Safe };
  return matchTypedIdea(text, options);
}

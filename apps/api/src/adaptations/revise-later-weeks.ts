import type { AdaptationContext } from '@stamina/domain';
import { reviseAvoidingAreas } from '@stamina/domain';
import type { UserTx } from '../db/types.ts';
import { readStoredWeeks } from '../program/read-stored-weeks.ts';
import { readAdaptationSessions } from './read-adaptation-sessions.ts';
import { reviseSessions } from './revise-sessions.ts';

/**
 * The same rewrite as the current week gets (`reviseAvoidingAreas`), for every stored week after
 * it: a Session nothing was done in that loads an area the person now excludes becomes a new
 * revision with exercises that avoid it (the same focus, else Recovery, else it is left as it is).
 * Each later week is read with its own place in its Block, so the new exercises are prescribed
 * for that week. One revision replaces one Session, so no Session is added or removed. `context`
 * is the current week's context from `readAdaptationContext`; the caller holds `lockUser`.
 */
export async function reviseLaterWeeks(
  tx: UserTx,
  userId: string,
  context: AdaptationContext,
): Promise<void> {
  const weeks = await readStoredWeeks(tx, userId);
  for (const week of weeks.filter(({ startsOn }) => startsOn > context.weekStartsOn)) {
    const weekContext: AdaptationContext = {
      ...context,
      weekStartsOn: week.startsOn,
      weekInBlock: week.weekInBlock,
      sessions: await readAdaptationSessions(tx, week.sessions),
    };
    await reviseSessions(tx, userId, reviseAvoidingAreas(weekContext));
  }
}

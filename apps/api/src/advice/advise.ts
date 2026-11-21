import { AdviceStatus, type AdviceRequest, type AdviceResult } from '@stamina/contracts';
import { Locale } from '@stamina/i18n';
import { eq } from 'drizzle-orm';
import type { AiGateway } from '../ai/index.ts';
import { profile } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { askAdvice } from './ask-advice.ts';
import { describeAdviceTopic } from './describe-advice-topic.ts';
import { findAdviceSuggestion } from './find-advice-suggestion.ts';

/**
 * One Advice request for a signed-in person: reads the topic's names and the person's language
 * under their own rows, then asks the model outside that transaction (a slow provider never holds
 * a connection). `null` when there is no profile or the topic names an id that does not exist (or
 * a Session that is not the person's): the caller answers `404` or `400`. An answer about a day,
 * week or Event carries the pending suggestion the person can change the plan through, if any
 * (`findAdviceSuggestion`).
 */
export async function advise(
  db: Db,
  gateway: AiGateway,
  userId: string,
  { topic, question }: AdviceRequest,
  now: Date,
): Promise<AdviceResult | null> {
  const read = await withUser(db, userId, async (tx) => {
    const [own] = await tx
      .select({ locale: profile.locale })
      .from(profile)
      .where(eq(profile.userId, userId));
    if (own === undefined) return null;
    const description = await describeAdviceTopic(tx, userId, topic);
    if (description === null) return null;
    return {
      description,
      locale: own.locale === Locale.El ? Locale.El : Locale.En,
      suggestionId: await findAdviceSuggestion(tx, userId, topic, now),
    };
  });
  if (read === null) return null;
  const result = await askAdvice(gateway, userId, {
    topic: read.description,
    question,
    locale: read.locale,
  });
  // The button comes from the rules, not the model, and only goes with an answer.
  return result.status === AdviceStatus.Ok && read.suggestionId !== null
    ? { ...result, suggestionId: read.suggestionId }
    : result;
}

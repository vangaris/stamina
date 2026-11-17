import type { AdviceRequest, AdviceResult } from '@stamina/contracts';
import { Locale } from '@stamina/i18n';
import { eq } from 'drizzle-orm';
import type { AiGateway } from '../ai/index.ts';
import { profile } from '../db/schema.ts';
import type { Db } from '../db/types.ts';
import { withUser } from '../db/with-user.ts';
import { askAdvice } from './ask-advice.ts';
import { describeAdviceTopic } from './describe-advice-topic.ts';

/**
 * One Advice request for a signed-in person: reads the topic's names and the person's language
 * under their own rows, then asks the model outside that transaction (a slow provider never holds
 * a connection). `null` when there is no profile or the topic names an id that does not exist (or
 * a Session that is not the person's): the caller answers `404` or `400`.
 */
export async function advise(
  db: Db,
  gateway: AiGateway,
  userId: string,
  { topic, question }: AdviceRequest,
): Promise<AdviceResult | null> {
  const read = await withUser(db, userId, async (tx) => {
    const [own] = await tx
      .select({ locale: profile.locale })
      .from(profile)
      .where(eq(profile.userId, userId));
    if (own === undefined) return null;
    const description = await describeAdviceTopic(tx, userId, topic);
    return description && { description, locale: own.locale === Locale.El ? Locale.El : Locale.En };
  });
  if (read === null) return null;
  return askAdvice(gateway, userId, { topic: read.description, question, locale: read.locale });
}

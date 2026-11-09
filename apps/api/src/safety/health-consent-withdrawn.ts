import { CONSENT_TEXT_VERSIONS, ConsentPurpose } from '@stamina/domain';
import { sql, type SQL } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

/**
 * A SQL condition on `userId` (a column holding a user's ID): the person withdrew the health-data
 * consent and has not granted it again at the current text version. Someone who never consented
 * is not matched (Screening itself refuses them), nor is someone whose old consent is merely
 * out of date (the client asks again). Shared by the route gate and the reminder run, so the two
 * can never disagree about who has withdrawn.
 */
export function healthConsentWithdrawn(userId: AnyPgColumn): SQL {
  const purpose = ConsentPurpose.HealthData;
  return sql`(exists (select 1 from consent w where w.user_id = ${userId} and w.purpose = ${purpose} and w.withdrawn_at is not null)
    and not exists (select 1 from consent a where a.user_id = ${userId} and a.purpose = ${purpose} and a.text_version = ${CONSENT_TEXT_VERSIONS[purpose]} and a.withdrawn_at is null))`;
}

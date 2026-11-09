import { MS_PER_DAY } from '@stamina/domain';
import { INACTIVITY_LIMIT_MONTHS, INACTIVITY_WARNING_DAYS } from './config.ts';
import type { InactivityCutoffs } from './types.ts';

/** The instants the sweep compares `last_active_at` and `inactivity_warned_at` with, for a run at `now` (UTC calendar months). */
export function inactivityCutoffs(now: Date): InactivityCutoffs {
  const windowMs = INACTIVITY_WARNING_DAYS * MS_PER_DAY;
  const deleteBefore = new Date(now);
  deleteBefore.setUTCMonth(deleteBefore.getUTCMonth() - INACTIVITY_LIMIT_MONTHS);
  return {
    warnBefore: new Date(deleteBefore.getTime() + windowMs),
    deleteBefore,
    warnedBy: new Date(now.getTime() - windowMs),
    deletionDate: new Date(now.getTime() + windowMs),
  };
}

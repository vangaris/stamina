import { INACTIVITY_LIMIT_MONTHS, INACTIVITY_WARNING_DAYS, MS_PER_DAY } from './config.ts';

export interface InactivityCutoffs {
  /** Last active before this: due a warning (`INACTIVITY_LIMIT_MONTHS` minus the warning window of inactivity). */
  warnBefore: Date;
  /** Last active before this: past the limit, so deletable once warned. */
  deleteBefore: Date;
  /** Warned at or before this: the warning window has run out. */
  warnedBy: Date;
  /** The day a warning sent at `now` promises: `now` plus the warning window. */
  deletionDate: Date;
}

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

import { AdaptationRule } from '../enums/adaptation-rule.ts';
import type { ActivityFact, CheckinFact } from '../types.ts';

/** The rules that are raised on one Check-in, with that Check-in's id as the trigger. */
const CHECKIN_RULES: readonly AdaptationRule[] = [
  AdaptationRule.PoorCheckin,
  AdaptationRule.SoreArea,
  AdaptationRule.LowSleep,
  AdaptationRule.LowEnergy,
];

/**
 * Whether what an Adaptation was raised on still stands. A Check-in rule was raised on one
 * Check-in; a Correction adds a newer Check-in for the same day, and `checkins` holds only the
 * latest of each day, so a suggestion whose Check-in is not there any more was built on a value
 * the person has since corrected. Every other rule stands on the Sessions, Activities and Load,
 * which the stale-basis check already covers, except that an unplanned-Activity suggestion was
 * raised on one Activity, which a cancelled Event is not any more (`activities` holds only those
 * that stand).
 */
export function isAdaptationSupported(
  ruleId: AdaptationRule,
  triggerKey: string,
  facts: {
    checkins: readonly Pick<CheckinFact, 'id'>[];
    activities: readonly Pick<ActivityFact, 'id'>[];
  },
): boolean {
  if (ruleId === AdaptationRule.UnplannedActivity) {
    return facts.activities.some(({ id }) => id === triggerKey);
  }
  return !CHECKIN_RULES.includes(ruleId) || facts.checkins.some(({ id }) => id === triggerKey);
}

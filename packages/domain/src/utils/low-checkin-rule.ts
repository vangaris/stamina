import { POOR_CHECKIN_SCORE } from '../config.ts';
import { AdaptationRule } from '../enums/adaptation-rule.ts';
import type { CheckinFact } from '../types.ts';

/**
 * Which single-answer rule a Check-in raises: `LowSleep` when sleep is at or below
 * `POOR_CHECKIN_SCORE`, else `LowEnergy` when energy is, else none. A Check-in with two low
 * answers is poor (`isPoorCheckin`) and has its own rule, so the caller asks this only for one
 * that is not. Soreness has its own rule (`SoreArea`), which needs a targeted area.
 */
export function lowCheckinRule(
  checkin: Pick<CheckinFact, 'sleep' | 'energy'>,
): AdaptationRule.LowSleep | AdaptationRule.LowEnergy | null {
  if (checkin.sleep <= POOR_CHECKIN_SCORE) return AdaptationRule.LowSleep;
  if (checkin.energy <= POOR_CHECKIN_SCORE) return AdaptationRule.LowEnergy;
  return null;
}

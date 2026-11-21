import { AdaptationRule } from '@stamina/domain';
import { canonicalJson, hashText } from '../program/index.ts';

/** Names "this event was prepared for": the same on every call, so a Change set with it is the record. */
export function eventPrepHash(activityId: string): Promise<string> {
  return hashText(canonicalJson({ ruleId: AdaptationRule.EventPrep, activityId }));
}

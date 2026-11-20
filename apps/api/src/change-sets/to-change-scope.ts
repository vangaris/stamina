import { AdaptationChangeKind, ChangeScope } from '@stamina/domain';

/**
 * How far an accepted Adaptation reached: a repeated week or a restarted Block remakes the week
 * in a new Block; every other change revises one or more Sessions of the current week.
 */
export function toChangeScope(kind: AdaptationChangeKind): ChangeScope {
  return kind === AdaptationChangeKind.RepeatWeek || kind === AdaptationChangeKind.RestartBlock
    ? ChangeScope.Week
    : ChangeScope.Day;
}

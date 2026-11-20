import { AdaptationChangeKind } from '../enums/adaptation-change-kind.ts';
import { ChangeScope } from '../enums/change-scope.ts';

/**
 * How far an accepted Adaptation reached: a repeated week or a restarted Block remakes the week
 * in a new Block; every other change revises one or more Sessions of the current week.
 */
export function toChangeScope(kind: AdaptationChangeKind): ChangeScope {
  return kind === AdaptationChangeKind.RepeatWeek || kind === AdaptationChangeKind.RestartBlock
    ? ChangeScope.Week
    : ChangeScope.Day;
}

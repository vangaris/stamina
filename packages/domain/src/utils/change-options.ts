import { AdaptationChangeKind } from '../enums/adaptation-change-kind.ts';
import { ChangeScope } from '../enums/change-scope.ts';
import type {
  AdaptationChange,
  AdaptationContext,
  AdaptationSession,
  ChangeOption,
  SessionRevisionRef,
} from '../types.ts';
import { applyAdaptation } from './apply-adaptation.ts';
import { dropSets } from './drop-sets.ts';
import { moveDestinations } from './move-destination.ts';
import { recoveryExercises } from './recovery-exercises.ts';
import { revisableSession } from './revisable-session.ts';

/**
 * Every change the rules would accept for the Session an unplanned Activity put at risk: make it a
 * Recovery Session or drop a set (it stays on its day, scope `Day`), or move it to another day of
 * the week (scope `Week`). Each one is checked with `applyAdaptation`, so an Option is never
 * offered that accepting would refuse, and every one only lightens. Empty when the Activity or
 * the Session is no longer there, or nothing fits. `trigger` names the Activity (`triggerKey`) and
 * the Session revision (`basis`) of the stored Adaptation.
 */
export function changeOptions(
  context: AdaptationContext,
  trigger: { triggerKey: string; basis: readonly SessionRevisionRef[] },
): ChangeOption[] {
  const activity = context.activities.find(({ id }) => id === trigger.triggerKey);
  const sessionId = trigger.basis[0]?.sessionId;
  const session: AdaptationSession | undefined =
    sessionId === undefined ? undefined : revisableSession(context, sessionId);
  if (activity === undefined || session === undefined) return [];

  const candidates: { id: string; scope: ChangeScope; change: AdaptationChange | null }[] = [
    {
      id: 'recovery',
      scope: ChangeScope.Day,
      change:
        recoveryExercises(context, session) === null
          ? null
          : { kind: AdaptationChangeKind.SwapToRecovery, sessionId: session.id },
    },
    {
      id: 'drop-set',
      scope: ChangeScope.Day,
      change:
        dropSets(session.exercises) === null
          ? null
          : { kind: AdaptationChangeKind.DropSet, sessionId: session.id },
    },
    ...moveDestinations(context, session, activity).map((to) => ({
      id: `move:${to}`,
      scope: ChangeScope.Week,
      change: {
        kind: AdaptationChangeKind.MoveSession,
        sessionId: session.id,
        from: session.date,
        to,
      } as const,
    })),
  ];
  return candidates.flatMap(({ id, scope, change }) =>
    change !== null && applyAdaptation(change, context) !== null ? [{ id, scope, change }] : [],
  );
}

import { SessionFocus } from '../enums/session-focus.ts';
import { SessionSlot } from '../enums/session-slot.ts';
import type { PickExercisesInput, PlannableExercise } from '../types.ts';
import { slotCandidates } from './slot-candidates.ts';
import { stylePool } from './style-pool.ts';

/**
 * `slotCandidates` with the person's training style applied where it counts: only a heavy
 * main-strength slot is narrowed (`stylePool`); warm-up, support, accessories and a Recovery
 * Session stay as they are. The rules picker, the pick spec (what the AI is offered and what
 * `validatePicks` accepts) and the fallback flag all read the pool from here, so they agree.
 */
export function styleSlotPool(
  input: PickExercisesInput,
  slot: SessionSlot,
  taken: ReadonlySet<string>,
): { pool: readonly PlannableExercise[]; fellBack: boolean } {
  const shaped = slot === SessionSlot.MainStrength && input.focus !== SessionFocus.Recovery;
  return stylePool(slotCandidates(input, slot, taken), shaped ? input.style : undefined);
}

import { MAX_NPS_SCORE, MIN_NPS_SCORE } from '@stamina/domain';
import { RoutePath } from '../../enums/route-path.ts';
import { PayAnswer } from './enums/pay-answer.ts';

export const ROUTE_WHEN_SIGNED_OUT = RoutePath.Start;

/** The NPS chips, lowest first: 0 = not at all likely, 10 = extremely likely. */
export const NPS_SCORES: readonly number[] = Array.from(
  { length: MAX_NPS_SCORE - MIN_NPS_SCORE + 1 },
  (_, index) => MIN_NPS_SCORE + index,
);

/** The pay chips, in the order they are shown. */
export const PAY_ANSWERS: readonly PayAnswer[] = [PayAnswer.Yes, PayAnswer.No];

/** Visible lines of the optional note. */
export const NOTE_ROWS = 3;

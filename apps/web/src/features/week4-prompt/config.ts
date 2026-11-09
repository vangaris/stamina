import { MAX_NPS_SCORE, MIN_NPS_SCORE } from '@stamina/domain';
import { RoutePath } from '../../enums/route-path.ts';
import { PayAnswer } from './enums/pay-answer.ts';
import { Week4MessageKey } from './enums/week4-message-key.ts';
import { Week4Status } from './enums/week4-status.ts';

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

/** What each pay chip says. */
export const PAY_LABEL_KEYS: Record<PayAnswer, Week4MessageKey> = {
  [PayAnswer.Yes]: Week4MessageKey.PayYes,
  [PayAnswer.No]: Week4MessageKey.PayNo,
};

/** The questions are on screen in these. */
export const ASKING_STATUSES: readonly Week4Status[] = [
  Week4Status.Asking,
  Week4Status.Sending,
  Week4Status.Failed,
];

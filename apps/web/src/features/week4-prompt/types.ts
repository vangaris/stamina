import type { Mediator } from '@stamina/app-core';
import type { RoutePath } from '../../enums/route-path.ts';
import type { PayAnswer } from './enums/pay-answer.ts';

export interface UseWeek4PromptOptions {
  /** Called when the person must sign in again. */
  onNavigate: (path: RoutePath) => void;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
  /** Makes the id of the answer. Defaults to `newId`. */
  newId?: () => string;
}

/** What the person has picked and written so far; the questions may still be open. */
export interface Week4Draft {
  pay: PayAnswer | undefined;
  nps: number | undefined;
  note: string;
}

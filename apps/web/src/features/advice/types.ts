import type { Mediator } from '@stamina/app-core';
import type { AdviceTopic } from '@stamina/contracts';
import type { RoutePath } from '../../enums/route-path.ts';

export interface UseAdviceOptions {
  /** Called when the person must sign in again. */
  onNavigate: (path: RoutePath) => void;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
}

export interface AdviceButtonProps {
  /** What the question is about, by id. */
  topic: AdviceTopic;
  /** The selection in words, shown first in the sheet and named by the button ("Lunch · chicken and rice"). */
  label: string;
}

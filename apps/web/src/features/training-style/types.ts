import type { Mediator } from '@stamina/app-core';
import type { RoutePath } from '../../enums/route-path.ts';

export interface UseTrainingStyleOptions {
  /** Called when the person must sign in again. */
  onNavigate: (path: RoutePath) => void;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
}

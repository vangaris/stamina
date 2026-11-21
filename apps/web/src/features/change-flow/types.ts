import type { Mediator } from '@stamina/app-core';
import type { AdaptationChange } from '@stamina/contracts';
import type { RoutePath } from '../../enums/route-path.ts';

export interface UseChangeFlowOptions {
  /** The suggestion the flow is about; `undefined` while no sheet is open. */
  adaptationId: () => string | undefined;
  /** Called when the person must sign in again. */
  onNavigate: (path: RoutePath) => void;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
}

export interface UseSuggestionFlowOptions {
  /** Called when the person must sign in again. */
  onNavigate: (path: RoutePath) => void;
  /** Called whenever the plan may have changed (an Option accepted): read it again. */
  onChanged: () => void;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
}

export interface ChangeFlowSheetProps {
  /** The suggestion the flow is about. */
  adaptationId: string;
  /** The sentence for what an Option's change does, in the person's language. */
  optionLabel: (change: AdaptationChange) => string;
}

export interface ChangeFlowSheetEmits {
  /** The person confirmed this Option. */
  (event: 'choose', optionId: string): void;
  /** The person asked to keep the plan as it is. */
  (event: 'keep'): void;
}

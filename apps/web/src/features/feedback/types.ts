import type { Mediator } from '@stamina/app-core';
import type { RoutePath } from '../../enums/route-path.ts';

export interface UseFeedbackOptions {
  /** Called when the person must sign in again. */
  onNavigate: (path: RoutePath) => void;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
  /** Makes the id of a note. Defaults to `newId`. */
  newId?: () => string;
}

export interface FeedbackMessageFieldProps {
  /** The visible label; it is the accessible name. */
  label: string;
  /** Helper text under the box. */
  hint?: string | undefined;
  /** The longest message, in characters. */
  maxlength: number;
  rows: number;
  disabled?: boolean;
}

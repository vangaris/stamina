import { AppErrorCode } from '@stamina/app-core';
import { RoutePath } from '../../enums/route-path.ts';
import { TrainingStyleMessageKey } from './enums/training-style-message-key.ts';

/** Where a person whose session has ended goes. */
export const ROUTE_WHEN_SIGNED_OUT = RoutePath.Start;

/** What a failed save says, by error code; anything else is `Failed`. */
export const TRAINING_STYLE_ERROR_KEYS: Partial<Record<AppErrorCode, TrainingStyleMessageKey>> = {
  [AppErrorCode.Offline]: TrainingStyleMessageKey.Offline,
};

/** The select's empty value: no style chosen. */
export const NO_STYLE = '';

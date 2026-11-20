import { AppErrorCode } from '@stamina/app-core';
import { RoutePath } from '../../enums/route-path.ts';
import { ExerciseLikesMessageKey } from './enums/exercise-likes-message-key.ts';

/** Where a person whose session has ended goes. */
export const ROUTE_WHEN_SIGNED_OUT = RoutePath.Start;

/** What a failed save says, by error code; anything else is `Failed`. */
export const EXERCISE_LIKES_ERROR_KEYS: Partial<Record<AppErrorCode, ExerciseLikesMessageKey>> = {
  [AppErrorCode.Offline]: ExerciseLikesMessageKey.Offline,
};

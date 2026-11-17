import { AppErrorCode } from '@stamina/app-core';
import { RoutePath } from '../../enums/route-path.ts';
import { ExerciseDislikesMessageKey } from './enums/exercise-dislikes-message-key.ts';

/** Where a person whose session has ended goes. */
export const ROUTE_WHEN_SIGNED_OUT = RoutePath.Start;

/** What a failed save says, by error code; anything else is `Failed`. */
export const EXERCISE_DISLIKES_ERROR_KEYS: Partial<
  Record<AppErrorCode, ExerciseDislikesMessageKey>
> = {
  [AppErrorCode.Offline]: ExerciseDislikesMessageKey.Offline,
};

/** The search box is a type-ahead: it filters as the person types, so it takes no length limit beyond this. */
export const EXERCISE_SEARCH_MAX_LENGTH = 60;

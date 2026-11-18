import { ApiPath } from '../enums/api-path.ts';
import type { ExerciseSubpath } from '../enums/exercise-subpath.ts';

/** `/exercises`, or `/exercises/names`; shared by the client and the server's routes. */
export function exercisePath(subpath?: ExerciseSubpath): string {
  return subpath === undefined ? ApiPath.Exercises : `${ApiPath.Exercises}/${subpath}`;
}

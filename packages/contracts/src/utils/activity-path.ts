import { ApiPath } from '../enums/api-path.ts';
import { ActivitySubpath } from '../enums/activity-subpath.ts';

/** `/activities`, or `/activities/week`; shared by the client and the server's routes. */
export function activityPath(subpath?: ActivitySubpath): string {
  return subpath === undefined ? ApiPath.Activities : `${ApiPath.Activities}/${subpath}`;
}

/** `/activities/{id}/cancel`: takes one Event off the calendar. */
export function cancelEventPath(activityId: string): string {
  return `${ApiPath.Activities}/${activityId}/${ActivitySubpath.Cancel}`;
}

/** `/activities/{id}/prep`: the draft (`GET`) and the accept (`POST`) of preparing for a tournament. */
export function eventPrepPath(activityId: string): string {
  return `${ApiPath.Activities}/${activityId}/${ActivitySubpath.Prep}`;
}

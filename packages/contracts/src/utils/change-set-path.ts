import { ApiPath } from '../enums/api-path.ts';
import type { ChangeSetSubpath } from '../enums/change-set-subpath.ts';

/** `/change-sets`, or `/change-sets/{id}/undo`; shared by the client and the server's routes. */
export function changeSetPath(changeSetId?: string, subpath?: ChangeSetSubpath): string {
  if (changeSetId === undefined) return ApiPath.ChangeSets;
  const base = `${ApiPath.ChangeSets}/${changeSetId}`;
  return subpath === undefined ? base : `${base}/${subpath}`;
}

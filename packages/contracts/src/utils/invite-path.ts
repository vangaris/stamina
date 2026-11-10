import { ApiPath } from '../enums/api-path.ts';
import type { InviteSubpath } from '../enums/invite-subpath.ts';

/** `/invites`, or `/invites/check`; shared by the client and the server's routes. */
export function invitePath(subpath?: InviteSubpath): string {
  return subpath === undefined ? ApiPath.Invites : `${ApiPath.Invites}/${subpath}`;
}

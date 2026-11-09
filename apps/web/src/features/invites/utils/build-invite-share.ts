import { InvitesMessageKey } from '../enums/invites-message-key.ts';
import type { InviteShareData, InviteTranslate } from '../types.ts';

/** What the share sheet is handed for one code: a title, a line carrying the code, and where to open Stamina. */
export function buildInviteShare(
  translate: InviteTranslate,
  code: string,
  url: string,
): InviteShareData {
  return {
    title: translate(InvitesMessageKey.ShareTitle),
    text: translate(InvitesMessageKey.ShareText, { code }),
    url,
  };
}

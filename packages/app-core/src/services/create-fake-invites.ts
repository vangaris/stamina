import type { InvitesResponse } from '@stamina/contracts';
import { INVITE_CODE_ALPHABET, INVITE_CODE_LENGTH, INVITES_PER_ACTIVE_USER } from '@stamina/domain';

const randomCode = () =>
  Array.from(
    { length: INVITE_CODE_LENGTH },
    () => INVITE_CODE_ALPHABET[Math.floor(Math.random() * INVITE_CODE_ALPHABET.length)]!,
  ).join('');

/**
 * What the fake API remembers of the codes people issued, with the server's rules: only an active
 * person has any, topped up to `INVITES_PER_ACTIVE_USER` on read and never beyond (the cap counts
 * every code ever issued); each says whether it was used, never by whom.
 */
export function createFakeInvites() {
  const issued = new Map<string, { code: string; createdAt: string }[]>();
  const read = (userId: string) => issued.get(userId) ?? [];
  return {
    /** Whether the code was issued to someone here (the fake's check accepts it until used). */
    isIssued: (code: string) =>
      [...issued.values()].some((entries) => entries.some((entry) => entry.code === code)),
    /** The user's codes with when each was issued (the data export), oldest first. */
    all: read,
    /** Account deletion: the codes stay with whoever has them, unlinked, as on the server. */
    forget(userId: string): void {
      issued.delete(userId);
    },
    list(userId: string, active: boolean, isRedeemed: (code: string) => boolean): InvitesResponse {
      if (!active) return { eligible: false };
      const entries = [...read(userId)];
      while (entries.length < INVITES_PER_ACTIVE_USER) {
        entries.push({ code: randomCode(), createdAt: new Date().toISOString() });
      }
      issued.set(userId, entries);
      return {
        eligible: true,
        invites: entries.map(({ code }) => ({ code, redeemed: isRedeemed(code) })),
      };
    },
  };
}

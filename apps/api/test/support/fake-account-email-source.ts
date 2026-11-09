import type { AccountEmailSource } from '../../src/inactivity/index.ts';

/** Stand-in for Neon Auth's user table: the sign-in address of each account the test registers. */
export function createFakeAccountEmails() {
  const emails = new Map<string, string>();
  const source: AccountEmailSource = {
    async emailsOf(userIds) {
      return new Map(
        userIds.flatMap((id) => (emails.has(id) ? [[id, emails.get(id)!] as const] : [])),
      );
    },
  };
  return {
    source,
    /** Gives the account a sign-in address. */
    set(userId: string, email: string) {
      emails.set(userId, email);
    },
    /** Takes the address away (an account without one). */
    remove(userId: string) {
      emails.delete(userId);
    },
  };
}

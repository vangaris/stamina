import { describe, expect, it } from 'vitest';
import { invitesResponseSchema } from './invites-schema.ts';

describe('invitesResponseSchema', () => {
  it('is either eligible with codes or not eligible with none', () => {
    expect(
      invitesResponseSchema.parse({
        eligible: true,
        invites: [{ code: 'ABCDEFGH23', redeemed: true }],
      }),
    ).toEqual({ eligible: true, invites: [{ code: 'ABCDEFGH23', redeemed: true }] });
    expect(invitesResponseSchema.parse({ eligible: false })).toEqual({ eligible: false });
  });

  it('refuses an eligible answer without codes, and strips anything else from a code', () => {
    expect(invitesResponseSchema.safeParse({ eligible: true }).success).toBe(false);
    expect(
      invitesResponseSchema.parse({
        eligible: true,
        invites: [{ code: 'ABCDEFGH23', redeemed: false, redeemedBy: 'someone' }],
      }),
    ).toEqual({ eligible: true, invites: [{ code: 'ABCDEFGH23', redeemed: false }] });
  });
});

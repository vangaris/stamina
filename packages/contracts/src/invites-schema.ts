import { z } from 'zod';

/** One of the codes the person issued; never says who used it. */
export const issuedInviteSchema = z.object({ code: z.string(), redeemed: z.boolean() });

/**
 * `GET /invites`: the person's own invite codes. Only an active person (one who has trained,
 * logged an Activity or sent a Check-in) can issue them; before that `eligible` is false and there are no codes.
 */
export const invitesResponseSchema = z.discriminatedUnion('eligible', [
  z.object({ eligible: z.literal(true), invites: z.array(issuedInviteSchema) }),
  z.object({ eligible: z.literal(false) }),
]);

/** An invite the person issued, in the data export. */
export const exportedInviteSchema = issuedInviteSchema.extend({ createdAt: z.iso.datetime() });

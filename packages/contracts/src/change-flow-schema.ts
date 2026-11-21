import { ChangeScope, IdeaOutcome } from '@stamina/domain';
import { z } from 'zod';
import { adaptationChangeSchema } from './adaptation-schema.ts';
import { TYPED_IDEA_MAX_LENGTH } from './config.ts';

/** One thing the rules can do about the trigger: a button. `scope` says how far it reaches. */
export const changeOptionSchema = z.object({
  id: z.string().min(1),
  scope: z.enum(ChangeScope),
  change: adaptationChangeSchema,
});

/** `GET /adaptations/{id}/options`: the Options the rules offer now (none when it was decided or no longer applies). */
export const changeOptionsSchema = z.object({ options: z.array(changeOptionSchema) });

/** `POST /adaptations/{id}/idea`: what the person typed. Read and forgotten: never stored, logged or sent on. */
export const typedIdeaSchema = z.object({
  text: z.string().trim().min(1).max(TYPED_IDEA_MAX_LENGTH),
});

/** What the idea became: an Option to confirm, keep the plan, pick from the buttons, or the safe reply. */
export const typedIdeaResultSchema = z.discriminatedUnion('outcome', [
  z.object({ outcome: z.literal(IdeaOutcome.Option), optionId: z.string().min(1) }),
  z.object({ outcome: z.literal(IdeaOutcome.Keep) }),
  z.object({ outcome: z.literal(IdeaOutcome.PickOne) }),
  z.object({ outcome: z.literal(IdeaOutcome.Safe) }),
]);

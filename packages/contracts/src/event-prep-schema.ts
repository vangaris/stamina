import { EventPrepKind } from '@stamina/domain';
import { z } from 'zod';
import { EventPrepRefusal } from './enums/event-prep-refusal.ts';
import { RecordStatus } from './enums/record-status.ts';
import { programWeekSchema } from './program-schema.ts';

/** One Session the reshape would change: the Session it replaces, its day, what it does, and its sets before and after. */
export const eventPrepChangeSchema = z.object({
  sessionId: z.uuid(),
  date: z.iso.date(),
  kind: z.enum(EventPrepKind),
  setsBefore: z.number().int().min(1),
  setsAfter: z.number().int().min(1),
});

/**
 * `GET /activities/{id}/prep`: what preparing for this tournament would change, as a draft nothing
 * is stored for. `refusal` says why there is none (the rules never reshape then); with none, an
 * empty `changes` is the same as `NothingToChange`.
 */
export const eventPrepDraftSchema = z.object({
  refusal: z.enum(EventPrepRefusal).nullable(),
  changes: z.array(eventPrepChangeSchema),
});

/**
 * `POST /activities/{id}/prep`: accepts the draft as the rules now compute it. `200` `Saved` with
 * the one Change set that holds every Session revision (undo restores them) and the Program as it
 * now is; `422` `Rejected` with why not.
 */
export const acceptEventPrepResultSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal(RecordStatus.Saved),
    changeSetId: z.uuid(),
    changes: z.array(eventPrepChangeSchema),
    program: programWeekSchema.nullable(),
  }),
  z.object({ status: z.literal(RecordStatus.Rejected), reason: z.enum(EventPrepRefusal) }),
]);

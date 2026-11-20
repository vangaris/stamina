import { AdaptationRule, ChangeScope } from '@stamina/domain';
import { z } from 'zod';
import { ChangeSetRejection } from './enums/change-set-rejection.ts';
import { RecordStatus } from './enums/record-status.ts';
import { programWeekSchema } from './program-schema.ts';

/** One accepted change to the Program, as the Calendar lists it. */
export const changeSetSchema = z.object({
  id: z.uuid(),
  /** What raised it: the rule of the accepted Adaptation. */
  trigger: z.enum(AdaptationRule),
  scope: z.enum(ChangeScope),
  createdAt: z.iso.datetime(),
  /** The last moment an Undo is allowed (`UNDO_WINDOW_HOURS` after it was accepted). */
  undoableUntil: z.iso.datetime(),
  undone: z.boolean(),
});

/** `GET /change-sets`: the person's latest Change sets, newest first. */
export const changeSetListSchema = z.object({ changeSets: z.array(changeSetSchema) });

/**
 * `POST /change-sets/{id}/undo` answers `200` with `Saved` (the Change set as it now is and the
 * Program; `recorded` false for a replay of an Undo the server has) or `422` with `Rejected` and
 * the Program to show instead.
 */
export const undoChangeSetResultSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal(RecordStatus.Saved),
    recorded: z.boolean(),
    changeSet: changeSetSchema,
    program: programWeekSchema.nullable(),
  }),
  z.object({
    status: z.literal(RecordStatus.Rejected),
    reason: z.enum(ChangeSetRejection),
    program: programWeekSchema.nullable(),
  }),
]);

/** A Change set in the data export: what made it and the Sessions it made. */
export const exportedChangeSetSchema = z.object({
  id: z.uuid(),
  trigger: z.enum(AdaptationRule),
  scope: z.enum(ChangeScope),
  ruleIds: z.array(z.enum(AdaptationRule)),
  rulesVersion: z.number().int().min(1),
  inputsHash: z.string(),
  createdAt: z.iso.datetime(),
  /** The Session rows the change made, in the order it made them. */
  sessionIds: z.array(z.uuid()),
  undoneAt: z.iso.datetime().nullable(),
});

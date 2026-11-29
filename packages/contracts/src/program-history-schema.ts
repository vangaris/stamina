import {
  Emphasis,
  LoadGuidance,
  PrescriptionUnit,
  SessionFocus,
  SessionSlot,
  SessionStatus,
  WEEKS_IN_BLOCK,
  Weekday,
} from '@stamina/domain';
import { z } from 'zod';

const isoDate = z.iso.date();

/** One exercise of a stored Session as it is stored, in the order it is done. */
export const exportedProgramExerciseSchema = z.object({
  position: z.number().int().min(0),
  exerciseId: z.string().min(1),
  slot: z.enum(SessionSlot),
  sets: z.number().int().min(1),
  repMin: z.number().int().min(1),
  repMax: z.number().int().min(1),
  unit: z.enum(PrescriptionUnit),
  rir: z.number().int().nullable(),
  loadGuidance: z.enum(LoadGuidance),
  /** The AI's one-line reason for the pick as stored; `null` when the rules picked it. */
  pickReason: z.string().nullable(),
});

/** One stored Session row: every revision is here, with the Session it replaced (`supersedesId`). */
export const exportedProgramSessionSchema = z.object({
  id: z.uuid(),
  supersedesId: z.uuid().nullable(),
  revision: z.number().int().min(1),
  weekInBlock: z.number().int().min(1).max(WEEKS_IN_BLOCK),
  date: isoDate,
  weekday: z.enum(Weekday),
  focus: z.enum(SessionFocus),
  minutes: z.number().int(),
  status: z.enum(SessionStatus),
  limited: z.boolean(),
  styleFallback: z.boolean(),
  beta: z.boolean(),
  rulesVersion: z.number().int().min(1),
  /** `null` while no AI picked the exercises. */
  model: z.string().nullable(),
  promptVersion: z.string().nullable(),
  inputsHash: z.string().length(64),
  createdAt: z.iso.datetime(),
  exercises: z.array(exportedProgramExerciseSchema),
});

export const exportedProgramBlockSchema = z.object({
  id: z.uuid(),
  position: z.number().int().min(1),
  emphasis: z.enum(Emphasis),
  startsOn: isoDate,
  createdAt: z.iso.datetime(),
  sessions: z.array(exportedProgramSessionSchema),
});

/**
 * A stored Program with every Block, every week's Sessions and every revision of each Session,
 * oldest first: the rows the logged sets and finished Sessions point at, which `program` (the
 * current week only) does not show.
 */
export const exportedProgramSchema = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  blocks: z.array(exportedProgramBlockSchema),
});

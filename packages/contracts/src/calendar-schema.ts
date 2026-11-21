import {
  CALENDAR_MAX_DAYS,
  DayType,
  EventKind,
  Intensity,
  SessionFocus,
  SessionStatus,
} from '@stamina/domain';
import { z } from 'zod';

/** `GET /calendar?from=&to=`: the days to read, `YYYY-MM-DD` on the person's calendar, both included. */
export const calendarQuerySchema = z.object({ from: z.iso.date(), to: z.iso.date() });

/** One day: its Session and Activities, the day type the meals use, and whether the day's Check-in was poor. */
export const calendarCellSchema = z.object({
  date: z.iso.date(),
  dayType: z.enum(DayType),
  session: z
    .object({
      id: z.uuid(),
      focus: z.enum(SessionFocus),
      minutes: z.number().int().min(1),
      status: z.enum(SessionStatus),
    })
    .nullable(),
  activities: z.array(
    z.object({
      id: z.uuid(),
      planned: z.boolean(),
      intensity: z.enum(Intensity),
      /** Set for an Event planned ahead and not yet played; null for a played Activity. */
      eventKind: z.enum(EventKind).nullable(),
    }),
  ),
  poorCheckin: z.boolean(),
});
export type CalendarCell = z.infer<typeof calendarCellSchema>;

/** The answer: one cell for every day asked for, oldest first, at most `CALENDAR_MAX_DAYS`. */
export const calendarSchema = z.object({
  cells: z.array(calendarCellSchema).max(CALENDAR_MAX_DAYS),
});
export type Calendar = z.infer<typeof calendarSchema>;

import {
  RequestType,
  type GetCalendarRequest,
  type Mediator,
  type Request,
} from '@stamina/app-core';
import type { Calendar, CalendarCell } from '@stamina/contracts';
import {
  DayType,
  Intensity,
  SessionFocus,
  SessionStatus,
  addDays,
  daysBetween,
} from '@stamina/domain';

/** The person's clock in tests: midday on Thursday 12 November 2026, on their calendar. */
export const LOCAL_NOW = new Date(2026, 10, 12, 12);
export const TODAY = '2026-11-12';

/** A day with nothing on it, unless `overrides` say otherwise. */
export const makeCell = (date: string, overrides: Partial<CalendarCell> = {}): CalendarCell => ({
  date,
  dayType: DayType.Rest,
  session: null,
  activities: [],
  poorCheckin: false,
  ...overrides,
});

/** A lower-body Session day. */
export const sessionCell = (date: string, id = `session-${date}`): CalendarCell =>
  makeCell(date, {
    dayType: DayType.Session,
    session: { id, focus: SessionFocus.Lower, minutes: 45, status: SessionStatus.Planned },
  });

/** A day with a hard Activity. */
export const hardActivityCell = (date: string): CalendarCell =>
  makeCell(date, {
    dayType: DayType.HardActivity,
    activities: [
      { id: `activity-${date}`, planned: true, intensity: Intensity.Hard, eventKind: null },
    ],
  });

/**
 * A mediator that answers Calendar requests with one cell per day asked for (`days` replace the
 * empty ones), and records what was sent.
 */
export function createMockMediator() {
  const state = {
    days: new Map<string, CalendarCell>(),
    error: undefined as Error | undefined,
    /** While set, a read waits for it before it is answered: a slow network. */
    gate: undefined as Promise<void> | undefined,
  };
  const requests: Request[] = [];

  const mediator = {
    send: async (request: Request) => {
      requests.push(request);
      if (request.type !== RequestType.GetCalendar) {
        throw new Error(`unexpected request ${request.type}`);
      }
      const { from, to } = request as GetCalendarRequest;
      await state.gate;
      if (state.error) throw state.error;
      return {
        cells: Array.from({ length: daysBetween(from, to) + 1 }, (_, offset) => {
          const date = addDays(from, offset);
          return state.days.get(date) ?? makeCell(date);
        }),
      } satisfies Calendar;
    },
  } as Mediator;

  return { mediator, state, requests };
}

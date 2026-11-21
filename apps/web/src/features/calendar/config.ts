import { AppErrorCode } from '@stamina/app-core';
import { SessionFocus } from '@stamina/domain';
import { RoutePath } from '../../enums/route-path.ts';
import { CalendarMessageKey } from './enums/calendar-message-key.ts';
import { CalendarView } from './enums/calendar-view.ts';

export const ROUTE_WHEN_SIGNED_OUT = RoutePath.Start;

/** The view the Calendar opens on: the Day view of today, which holds what Today held. */
export const DEFAULT_CALENDAR_VIEW = CalendarView.Day;

/** What a request that failed shows: the message for its error code, else the generic one. */
export const LOAD_ERROR_KEYS: Partial<Record<AppErrorCode, CalendarMessageKey>> = {
  [AppErrorCode.Offline]: CalendarMessageKey.Offline,
};

/** Days of the Calendar are UTC calendar days, so they are written in UTC too: "Mon 9 Nov". */
export const DAY_HEADING_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
};
export const MONTH_HEADING_FORMAT: Intl.DateTimeFormatOptions = {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
};
export const SHORT_DAY_FORMAT: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
};

/** Weeks start on Monday. `Date#getUTCDay` counts Sunday as 0, so a day is this many days after its Monday. */
export const DAYS_AFTER_MONDAY_OFFSET = 6;

/** The Session dot's fill by Session focus: the colour of that focus's tag, so Month matches Week. */
export const SESSION_DOT_CLASSES: Record<SessionFocus, string> = {
  [SessionFocus.Lower]: 'bg-session-lower',
  [SessionFocus.Upper]: 'bg-session-upper',
  [SessionFocus.Recovery]: 'bg-session-recovery',
};

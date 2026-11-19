import type { Mediator } from '@stamina/app-core';
import type { CalendarCell } from '@stamina/contracts';
import type { Locale } from '@stamina/i18n';
import type { RoutePath } from '../../enums/route-path.ts';

export type { CalendarCell };

export interface UseCalendarOptions {
  /** Called when the person must sign in again. */
  onNavigate: (path: RoutePath) => void;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
  /** The time now, for "today" on the person's calendar. Defaults to the browser's clock. */
  now?: () => Date;
}

/** What the views that show whole days need besides the days: which is today and the person's language. */
export interface CalendarViewProps {
  cells: readonly CalendarCell[];
  /** `YYYY-MM-DD` on the person's calendar. */
  today: string;
  locale: Locale;
}

export interface MonthViewProps extends CalendarViewProps {
  /** A day of the month on show: days of the neighbouring months in the grid are dimmed. */
  anchor: string;
}

export interface DayViewProps {
  cell: CalendarCell;
  today: string;
  locale: Locale;
}

export interface DayCellProps {
  cell: CalendarCell;
  today: string;
  locale: Locale;
  /** Dimmed: a day outside the month on show. */
  outside?: boolean;
}

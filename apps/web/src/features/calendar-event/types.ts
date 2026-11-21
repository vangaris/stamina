import type { Mediator } from '@stamina/app-core';
import type { CalendarCell } from '@stamina/contracts';
import type { RoutePath } from '../../enums/route-path.ts';

export interface UseAddEventOptions {
  /** Called when the person must sign in again. */
  onNavigate: (path: RoutePath) => void;
  /** Called after the plan or the calendar changed (an Event added, a change accepted): read it again. */
  onChanged: () => void;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
  /** Makes the id of an Event. Defaults to `newId`. */
  newId?: () => string;
  /** The current time. Defaults to `new Date()`. */
  now?: () => Date;
}

export interface UseEventPrepOptions {
  onNavigate: (path: RoutePath) => void;
  /** Called after the plan changed (the reshape accepted or undone): read the Calendar again. */
  onChanged: () => void;
  mediator?: Mediator;
}

export interface EventPrepSheetProps {
  /** The tournament to prepare for. */
  activityId: string;
}

export interface EventPrepSheetEmits {
  (event: 'changed'): void;
}

export interface UseCancelEventOptions {
  onNavigate: (path: RoutePath) => void;
  /** Called after an Event was cancelled: read the calendar again. */
  onChanged: () => void;
  mediator?: Mediator;
}

/** One Event on a day, as the list shows it. */
export interface EventView {
  id: string;
  kind: NonNullable<CalendarCell['activities'][number]['eventKind']>;
}

export interface EventListProps {
  /** The Events of the day. */
  events: readonly EventView[];
}

export interface EventListEmits {
  /** An Event was cancelled: the Calendar reads again. */
  (event: 'changed'): void;
}

export interface AddEventSheetEmits {
  /** The Calendar or the plan changed: read it again. */
  (event: 'changed'): void;
}

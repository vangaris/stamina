import { AppError, AppErrorCode, getCalendar } from '@stamina/app-core';
import type { CalendarCell } from '@stamina/contracts';
import { toLocalDate } from '@stamina/dates';
import { computed, ref, shallowRef } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { toMessageKey } from '../../../utils/to-message-key.ts';
import { DEFAULT_CALENDAR_VIEW, LOAD_ERROR_KEYS, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { CalendarDirection } from '../enums/calendar-direction.ts';
import { CalendarMessageKey } from '../enums/calendar-message-key.ts';
import { CalendarStatus } from '../enums/calendar-status.ts';
import { CalendarView } from '../enums/calendar-view.ts';
import type { UseCalendarOptions } from '../types.ts';
import { calendarRange } from '../utils/calendar-range.ts';
import { shiftCalendarAnchor } from '../utils/shift-calendar-anchor.ts';

/**
 * The Calendar: which view is open (Day, Week or Month), the day it is around, and the days the
 * server answers for that range. Every change of view or day asks again; an answer that arrives
 * after a newer ask is dropped. The days and what is on them come from the server; this only moves
 * about them. Nothing is logged: a poor Check-in flag is health data.
 */
export function useCalendar(options: UseCalendarOptions) {
  const mediator = options.mediator ?? useMediator();
  const now = options.now ?? (() => new Date());

  const view = ref(DEFAULT_CALENDAR_VIEW);
  const anchor = ref(toLocalDate(now()));
  const status = ref(CalendarStatus.Loading);
  const messageKey = ref<CalendarMessageKey | undefined>();
  const cells = shallowRef<readonly CalendarCell[]>([]);
  let latestAsk = 0;

  /** The person's own today, read each time it is asked: the screen can stay open past midnight. */
  const today = () => toLocalDate(now());
  const range = computed(() => calendarRange(view.value, anchor.value));
  const dayCell = computed(() => cells.value.find(({ date }) => date === anchor.value));

  async function read(showLoading: boolean) {
    const ask = ++latestAsk;
    if (showLoading) status.value = CalendarStatus.Loading;
    messageKey.value = undefined;
    const { from, to } = range.value;
    try {
      const calendar = await mediator.send(getCalendar(from, to));
      if (ask !== latestAsk) return;
      cells.value = calendar.cells;
      status.value = CalendarStatus.Ready;
    } catch (error) {
      if (ask !== latestAsk) return;
      if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
        options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
        return;
      }
      messageKey.value = toMessageKey(error, LOAD_ERROR_KEYS, CalendarMessageKey.Failed);
      status.value = CalendarStatus.Failed;
    }
  }

  /** Asks for the range with a loading state: the views give way until the answer is here. */
  const load = () => read(true);
  /**
   * Asks again without the loading state, so a sheet open over the day (an Event's Prepare, an
   * Advice answer) keeps its place while the plan it changed is read again.
   */
  const refresh = () => read(false);

  const setView = (next: CalendarView) => {
    view.value = next;
    return load();
  };
  const move = (direction: CalendarDirection) => {
    anchor.value = shiftCalendarAnchor(view.value, anchor.value, direction);
    return load();
  };
  const goToday = () => {
    anchor.value = today();
    return load();
  };
  /** Opens one day, from a day of the Week or Month view. */
  const openDay = (date: string) => {
    anchor.value = date;
    view.value = CalendarView.Day;
    return load();
  };

  return {
    view,
    anchor,
    today,
    status,
    messageKey,
    cells,
    dayCell,
    range,
    load,
    refresh,
    setView,
    move,
    goToday,
    openDay,
    previous: () => move(CalendarDirection.Previous),
    next: () => move(CalendarDirection.Next),
  };
}

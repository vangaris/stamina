import { AppError, AppErrorCode, RequestType, type GetCalendarRequest } from '@stamina/app-core';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path';
import { CalendarMessageKey } from '../enums/calendar-message-key';
import { CalendarStatus } from '../enums/calendar-status';
import { CalendarView } from '../enums/calendar-view';
import { createMockMediator, LOCAL_NOW, sessionCell, TODAY } from '../testing/create-mock-mediator';
import { useCalendar } from './useCalendar';

function setup() {
  const mock = createMockMediator();
  const onNavigate = vi.fn();
  const flow = useCalendar({ onNavigate, mediator: mock.mediator, now: () => LOCAL_NOW });
  const asked = () =>
    mock.requests.map((request) => {
      const { from, to } = request as GetCalendarRequest;
      return [request.type, from, to];
    });
  return { ...mock, onNavigate, flow, asked };
}

describe('useCalendar', () => {
  it('opens on the Day view of today, asking for that one day', async () => {
    const { flow, asked } = setup();

    await flow.load();

    expect(flow.view.value).toBe(CalendarView.Day);
    expect(flow.anchor.value).toBe(TODAY);
    expect(flow.today()).toBe(TODAY);
    expect(asked()).toEqual([[RequestType.GetCalendar, TODAY, TODAY]]);
    expect(flow.status.value).toBe(CalendarStatus.Ready);
    expect(flow.cells.value).toHaveLength(1);
  });

  it('reads today again each time, so a screen left open past midnight moves on', async () => {
    const mock = createMockMediator();
    let clock = LOCAL_NOW;
    const flow = useCalendar({ onNavigate: vi.fn(), mediator: mock.mediator, now: () => clock });
    expect(flow.today()).toBe(TODAY);

    clock = new Date(2026, 10, 13, 0, 5);
    expect(flow.today()).toBe('2026-11-13');
    await flow.goToday();
    expect(flow.anchor.value).toBe('2026-11-13');
  });

  it('shows what the server answers for each day', async () => {
    const { flow, state } = setup();
    state.days.set('2026-11-10', sessionCell('2026-11-10'));

    await flow.setView(CalendarView.Week);

    expect(flow.cells.value.filter(({ session }) => session !== null)).toHaveLength(1);
  });

  it('reads again without the loading state on refresh, so what is open over the day keeps its place', async () => {
    const { flow, state } = setup();
    await flow.setView(CalendarView.Week);
    state.days.set('2026-11-10', sessionCell('2026-11-10'));

    const refreshing = flow.refresh();
    expect(flow.status.value).toBe(CalendarStatus.Ready);
    await refreshing;

    expect(flow.status.value).toBe(CalendarStatus.Ready);
    expect(flow.cells.value.filter(({ session }) => session !== null)).toHaveLength(1);
  });

  it('asks for one day, the whole month grid, or the week as the view changes', async () => {
    const { flow, asked } = setup();

    await flow.setView(CalendarView.Day);
    await flow.setView(CalendarView.Month);
    await flow.setView(CalendarView.Week);

    expect(asked().map(([, from, to]) => [from, to])).toEqual([
      ['2026-11-12', '2026-11-12'],
      ['2026-10-26', '2026-12-06'],
      ['2026-11-09', '2026-11-15'],
    ]);
  });

  it('moves back and forward by the view`s own step, and back to today', async () => {
    const { flow } = setup();
    await flow.setView(CalendarView.Week);

    await flow.next();
    expect(flow.anchor.value).toBe('2026-11-19');
    await flow.previous();
    await flow.previous();
    expect(flow.anchor.value).toBe('2026-11-05');
    await flow.goToday();
    expect(flow.anchor.value).toBe(TODAY);

    await flow.setView(CalendarView.Month);
    await flow.next();
    expect(flow.anchor.value).toBe('2026-12-01');
  });

  it('opens one day from the Week or Month view', async () => {
    const { flow, state } = setup();
    state.days.set('2026-11-10', sessionCell('2026-11-10', 'tuesday'));
    await flow.load();

    await flow.openDay('2026-11-10');

    expect(flow.view.value).toBe(CalendarView.Day);
    expect(flow.anchor.value).toBe('2026-11-10');
    expect(flow.dayCell.value?.session?.id).toBe('tuesday');
  });

  describe('when it cannot read', () => {
    it('says it is offline for an offline error and keeps the screen out of Ready', async () => {
      const { flow, state } = setup();
      state.error = new AppError(AppErrorCode.Offline);

      await flow.load();

      expect(flow.status.value).toBe(CalendarStatus.Failed);
      expect(flow.messageKey.value).toBe(CalendarMessageKey.Offline);
    });

    it('gives the general message for any other failure, and a retry works', async () => {
      const { flow, state } = setup();
      state.error = new Error('boom');
      await flow.load();
      expect(flow.messageKey.value).toBe(CalendarMessageKey.Failed);

      state.error = undefined;
      await flow.load();
      expect(flow.status.value).toBe(CalendarStatus.Ready);
      expect(flow.messageKey.value).toBeUndefined();
    });

    it('sends a person who must sign in again to the start', async () => {
      const { flow, state, onNavigate } = setup();
      state.error = new AppError(AppErrorCode.Unauthorized);

      await flow.load();

      expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
    });
  });

  it('drops an answer that arrives after a newer ask', async () => {
    const { flow, state } = setup();
    let release!: () => void;
    state.gate = new Promise<void>((resolve) => (release = resolve));
    state.days.set('2026-11-10', sessionCell('2026-11-10'));
    const slow = flow.load();
    state.gate = undefined;
    state.days.clear();

    await flow.setView(CalendarView.Day);
    release();
    await slow;

    expect(flow.cells.value).toHaveLength(1);
    expect(flow.cells.value[0]!.date).toBe(TODAY);
  });
});

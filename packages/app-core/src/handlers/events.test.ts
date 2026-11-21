import {
  ActivityRejection,
  EventPrepRefusal,
  RecordStatus,
  SportKind,
  type AddEvent,
} from '@stamina/contracts';
import { ActivitySource, addDays, EventKind, Intensity, LaunchSport } from '@stamina/domain';
import { newId } from '@stamina/ids';
import { describe, expect, it } from 'vitest';
import { QUEUED_RESULT } from '../config.ts';
import { createAppSync } from '../create-app-sync.ts';
import { createServices } from '../create-services.ts';
import { ServicesMode } from '../enums/services-mode.ts';
import {
  AppErrorCode,
  acceptEventPrep,
  addEvent,
  cancelEvent,
  exportData,
  getCalendar,
  getEventPrep,
  isQueued,
  logActivity,
} from '../index.ts';
import { signedUp } from '../testing/signed-up.ts';

const today = () => new Date().toISOString().slice(0, 10);

const eventOn = (date: string, overrides: Partial<AddEvent> = {}): AddEvent => ({
  id: newId(),
  kind: EventKind.Padel,
  sport: { kind: SportKind.Launch, sport: LaunchSport.Padel },
  date,
  minutes: 90,
  ...overrides,
});

async function setup() {
  const network = { online: true };
  const base = createServices({ mode: ServicesMode.Test });
  const ready = await signedUp(undefined, {
    api: base.api,
    auth: base.auth,
    network: { isOnline: () => network.online },
  });
  const sync = createAppSync({ services: ready.services, stores: ready.stores });
  return { ...ready, network, sync, server: base.api };
}

describe('Events through the mediator', () => {
  it('plans an Event more than a day ahead, shows it on the Calendar, and counts no Load', async () => {
    const { mediator, server } = await setup();
    const event = eventOn(addDays(today(), 30), { kind: EventKind.Tournament });

    const result = await mediator.send(addEvent(event));

    expect(result).toMatchObject({
      status: RecordStatus.Saved,
      recorded: true,
      activity: { source: ActivitySource.Event, intensity: Intensity.Hard, planned: false },
    });
    const { cells } = await server.getCalendar(event.date, event.date);
    expect(cells[0]!.activities).toEqual([
      expect.objectContaining({ id: event.id, eventKind: EventKind.Tournament }),
    ]);
    expect((await server.getWeekLoad()).activityLoad).toBe(0);
    expect(await mediator.send(getCalendar(event.date, event.date))).toMatchObject({
      cells: [{ activities: [expect.objectContaining({ id: event.id })] }],
    });
  });

  it('answers Rejected for a day out of range, and replays the same id safely', async () => {
    const { mediator } = await setup();

    expect(await mediator.send(addEvent(eventOn(addDays(today(), 400))))).toEqual({
      status: RecordStatus.Rejected,
      reason: ActivityRejection.DateOutOfRange,
    });
    const event = eventOn(addDays(today(), 5));
    await mediator.send(addEvent(event));
    expect(await mediator.send(addEvent(event))).toMatchObject({ recorded: false });
  });

  it('waits in the offline queue and sends once the person is back online', async () => {
    const { mediator, network, sync, services, server } = await setup();
    const event = eventOn(addDays(today(), 10));
    network.online = false;

    const queued = await mediator.send(addEvent(event));

    expect(queued).toBe(QUEUED_RESULT);
    expect(isQueued(queued)).toBe(true);
    network.online = true;
    await sync();
    expect(await services.offlineQueue.pending()).toEqual([]);
    const { cells } = await server.getCalendar(event.date, event.date);
    expect(cells[0]!.activities).toHaveLength(1);
  });

  it('cancels an Event, which leaves the Calendar and shows in the export, and a second cancel is a replay', async () => {
    const { mediator, server } = await setup();
    const event = eventOn(addDays(today(), 12));
    await mediator.send(addEvent(event));

    expect(await mediator.send(cancelEvent(event.id))).toEqual({ recorded: true });
    expect(await mediator.send(cancelEvent(event.id))).toEqual({ recorded: false });

    expect((await server.getCalendar(event.date, event.date)).cells[0]!.activities).toEqual([]);
    expect((await mediator.send(exportData())).activityCancels).toEqual([
      expect.objectContaining({ activityId: event.id, reason: 'cancelled' }),
    ]);
  });

  it('refuses to cancel what is not the person’s Event', async () => {
    const { mediator } = await setup();

    await expect(mediator.send(cancelEvent(newId()))).rejects.toBeDefined();
  });

  it('takes the Event off the Calendar when the day is played, so it counts once', async () => {
    const { mediator, server } = await setup();
    const event = eventOn(today());
    await mediator.send(addEvent(event));

    await mediator.send(
      logActivity({
        id: newId(),
        sport: event.sport,
        date: today(),
        minutes: 90,
        intensity: Intensity.Hard,
        hot: false,
      }),
    );

    const activities = (await server.getCalendar(today(), today())).cells[0]!.activities;
    expect(activities.map(({ eventKind }) => eventKind)).toEqual([null]);
    expect((await mediator.send(exportData())).activityCancels).toEqual([
      expect.objectContaining({ activityId: event.id, reason: 'played' }),
    ]);
  });
});

describe('preparing for a tournament through the mediator', () => {
  it('says there is nothing to change for a tournament the fake has no Sessions around', async () => {
    const { mediator } = await setup();
    const event = eventOn(addDays(today(), 20), { kind: EventKind.Tournament });
    await mediator.send(addEvent(event));

    expect(await mediator.send(getEventPrep(event.id))).toEqual({
      refusal: EventPrepRefusal.NothingToChange,
      changes: [],
    });
    expect(await mediator.send(acceptEventPrep(event.id))).toEqual({
      status: RecordStatus.Rejected,
      reason: EventPrepRefusal.NothingToChange,
    });
  });

  it('finds only a planned tournament, and needs the server', async () => {
    const { mediator, network } = await setup();
    const padel = eventOn(addDays(today(), 5));
    await mediator.send(addEvent(padel));

    await expect(mediator.send(getEventPrep(padel.id))).rejects.toBeDefined();
    await expect(mediator.send(acceptEventPrep(newId()))).rejects.toBeDefined();
    network.online = false;
    await expect(mediator.send(getEventPrep(padel.id))).rejects.toMatchObject({
      code: AppErrorCode.Offline,
    });
    await expect(mediator.send(acceptEventPrep(padel.id))).rejects.toMatchObject({
      code: AppErrorCode.Offline,
    });
  });
});

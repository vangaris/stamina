import { describe, expect, it } from 'vitest';
import { addDays, CALENDAR_MAX_DAYS } from '@stamina/domain';
import { CALENDAR_CACHE_DAYS } from '../config.ts';
import { createServices } from '../create-services.ts';
import { ServicesMode } from '../enums/services-mode.ts';
import { AppErrorCode, getCalendar } from '../index.ts';
import { buildProfileAnswers } from '../testing/build-profile-answers.ts';
import { signedUp } from '../testing/signed-up.ts';

async function setup() {
  const network = { online: true };
  const base = createServices({ mode: ServicesMode.Test });
  const ready = await signedUp(buildProfileAnswers(), {
    api: base.api,
    auth: base.auth,
    network: { isOnline: () => network.online },
  });
  /** The day the app's own clock shows: the Calendar keeps days from this one. */
  const today = () => ready.services.clock.wallTime().toISOString().slice(0, 10);
  return { ...ready, network, server: base.api, today };
}

describe('reading the Calendar through the mediator', () => {
  it('answers one cell per day from the server, oldest first', async () => {
    const { mediator, today } = await setup();

    const calendar = await mediator.send(getCalendar(today(), addDays(today(), 6)));

    expect(calendar.cells.map(({ date }) => date)).toEqual(
      Array.from({ length: 7 }, (_, offset) => addDays(today(), offset)),
    );
  });

  it('refuses a range of more than the most days, as the server does', async () => {
    const { mediator, today } = await setup();

    await expect(
      mediator.send(getCalendar(today(), addDays(today(), CALENDAR_MAX_DAYS))),
    ).rejects.toMatchObject({ code: AppErrorCode.Unknown });
  });

  it('rejects a request whose days are not dates, before it reaches the server', async () => {
    const { mediator, today } = await setup();

    await expect(mediator.send(getCalendar('soon', today()))).rejects.toBeDefined();
  });

  describe('offline', () => {
    it('answers a range inside the kept days, and nothing else', async () => {
      const { mediator, network, services, today } = await setup();
      const month = await mediator.send(getCalendar(today(), addDays(today(), 41)));
      expect((await services.planCache.readCalendar())!.cells).toHaveLength(CALENDAR_CACHE_DAYS);
      network.online = false;

      const week = await mediator.send(getCalendar(today(), addDays(today(), 6)));
      expect(week.cells).toEqual(month.cells.slice(0, 7));

      await expect(mediator.send(getCalendar(today(), addDays(today(), 7)))).rejects.toMatchObject({
        code: AppErrorCode.Offline,
      });
      await expect(mediator.send(getCalendar(addDays(today(), -1), today()))).rejects.toMatchObject(
        { code: AppErrorCode.Offline },
      );
    });

    it('keeps nothing from a range that does not reach today', async () => {
      const { mediator, network, services, today } = await setup();
      await mediator.send(getCalendar(addDays(today(), 14), addDays(today(), 20)));
      network.online = false;

      expect(await services.planCache.readCalendar()).toBeUndefined();
      await expect(mediator.send(getCalendar(today(), addDays(today(), 6)))).rejects.toMatchObject({
        code: AppErrorCode.Offline,
      });
    });

    it('rejects Offline when nothing was ever fetched', async () => {
      const { mediator, network, today } = await setup();
      network.online = false;

      await expect(mediator.send(getCalendar(today(), today()))).rejects.toMatchObject({
        code: AppErrorCode.Offline,
      });
    });
  });
});

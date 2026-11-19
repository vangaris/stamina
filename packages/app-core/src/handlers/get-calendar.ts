import { z } from 'zod';
import { defineRequest } from '../define-request.ts';
import { OfflinePolicy } from '../enums/offline-policy.ts';
import { RequestType } from '../enums/request-type.ts';
import type { GetCalendarRequest, Services, Stores } from '../types.ts';
import { keepCalendarDays } from '../utils/keep-calendar-days.ts';
import { readThroughCache } from '../utils/read-through-cache.ts';
import { serveCalendarRange } from '../utils/serve-calendar-range.ts';

export const getCalendar = (from: string, to: string): GetCalendarRequest => ({
  type: RequestType.GetCalendar,
  from,
  to,
});

/**
 * One cell per day from `from` to `to` (at most 42 days), as the server worked them out. Online it
 * is the server's answer, and the days from today for `CALENDAR_CACHE_DAYS` days are kept for the
 * next time there is no signal. Offline it answers only a range the kept days cover (this week
 * ahead, never a Month) and otherwise rejects `AppErrorCode.Offline`. `Always` because the handler
 * copes with being offline itself. Never logged: a poor Check-in flag is health data.
 */
export const getCalendarDefinition = defineRequest<GetCalendarRequest, Services, Stores>({
  schema: z.object({
    type: z.literal(RequestType.GetCalendar),
    from: z.iso.date(),
    to: z.iso.date(),
  }),
  offline: OfflinePolicy.Always,
  handler: ({ from, to }, { services }) =>
    readThroughCache({
      isOnline: () => services.network.isOnline(),
      load: () => services.api.getCalendar(from, to),
      save: async (fresh) => {
        const kept = keepCalendarDays(fresh, services.clock.wallTime().toISOString().slice(0, 10));
        if (kept.cells.length > 0) await services.planCache.saveCalendar(kept);
      },
      cached: async () => serveCalendarRange(await services.planCache.readCalendar(), from, to),
    }),
});

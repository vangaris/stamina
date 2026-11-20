import type { Calendar } from '@stamina/contracts';
import { DayType, addDays } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { CALENDAR_CACHE_DAYS } from '../config.ts';
import { keepCalendarDays } from './keep-calendar-days.ts';

const TODAY = '2026-11-09';
const month: Calendar = {
  cells: Array.from({ length: 20 }, (_, offset) => ({
    date: addDays(addDays(TODAY, -3), offset),
    dayType: DayType.Rest,
    session: null,
    activities: [],
    poorCheckin: false,
  })),
};

describe('keepCalendarDays', () => {
  it('keeps today and the days after it, for the days the cache covers', () => {
    const kept = keepCalendarDays(month, TODAY).cells.map(({ date }) => date);
    expect(kept).toHaveLength(CALENDAR_CACHE_DAYS);
    expect(kept[0]).toBe(TODAY);
    expect(kept.at(-1)).toBe(addDays(TODAY, CALENDAR_CACHE_DAYS - 1));
  });

  it('keeps nothing from a range that does not reach today', () => {
    expect(keepCalendarDays({ cells: month.cells.slice(0, 2) }, TODAY).cells).toEqual([]);
  });
});

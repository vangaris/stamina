import { describe, expect, it } from 'vitest';
import { TOP_UP_BELOW_WEEKS, WEEKS_AHEAD } from '../config.ts';
import { Emphasis } from '../enums/emphasis.ts';
import { PADEL_GENERATION, WEEK_START } from '../testing/adaptation-fixtures.ts';
import { addDays } from './add-days.ts';
import { generateWeek } from './generate-week.ts';
import { generateWeeksAhead } from './generate-weeks-ahead.ts';

const ahead = (weeks: number, weekInBlock = 1, extra: { emphasis?: Emphasis } = {}) =>
  generateWeeksAhead({ ...PADEL_GENERATION, weekInBlock, startsOn: WEEK_START, weeks, ...extra });

describe('generateWeeksAhead', () => {
  it('makes the weeks asked for, a week apart, with the Block week cycling 1 to 4', () => {
    const made = ahead(6);
    expect(made.map(({ week }) => week.weekInBlock)).toEqual([1, 2, 3, 4, 1, 2]);
    expect(made.map(({ week }) => week.startsOn)).toEqual(
      [0, 7, 14, 21, 28, 35].map((days) => addDays(WEEK_START, days)),
    );
  });

  it('counts the Blocks after the first week`s Block', () => {
    expect(ahead(4, 3).map(({ blockOffset }) => blockOffset)).toEqual([0, 0, 1, 1]);
    expect(ahead(4, 3).map(({ week }) => week.weekInBlock)).toEqual([3, 4, 1, 2]);
  });

  it('gives each week the Sessions generateWeek gives for that date and Block week', () => {
    for (const { week } of ahead(WEEKS_AHEAD)) {
      expect(week).toEqual(
        generateWeek({
          ...PADEL_GENERATION,
          weekInBlock: week.weekInBlock,
          startsOn: week.startsOn,
          emphasis: week.emphasis,
        }),
      );
    }
  });

  it('keeps one Emphasis through a Block, the one given for the first Block', () => {
    const made = ahead(4, 2, { emphasis: Emphasis.StrengthEndurance });
    const nextBlock = generateWeek({
      ...PADEL_GENERATION,
      weekInBlock: 1,
      startsOn: addDays(WEEK_START, 21),
    })!.emphasis;
    expect(made.map(({ week }) => week.emphasis)).toEqual([
      Emphasis.StrengthEndurance,
      Emphasis.StrengthEndurance,
      Emphasis.StrengthEndurance,
      nextBlock,
    ]);
  });

  it('chooses the Emphasis of a later Block as a new Block does today', () => {
    const [, , , , fifth] = ahead(5);
    expect(fifth!.week.emphasis).toBe(
      generateWeek({ ...PADEL_GENERATION, weekInBlock: 1, startsOn: fifth!.week.startsOn })!
        .emphasis,
    );
  });

  it('is deterministic', () => {
    expect(ahead(WEEKS_AHEAD)).toEqual(ahead(WEEKS_AHEAD));
  });

  it('makes nothing for zero weeks, and nothing when the library cannot fill a week', () => {
    expect(ahead(0)).toEqual([]);
    expect(
      generateWeeksAhead({
        ...PADEL_GENERATION,
        library: [],
        weekInBlock: 1,
        startsOn: WEEK_START,
        weeks: WEEKS_AHEAD,
      }),
    ).toEqual([]);
  });

  it('tops up before the stored weeks run out', () => {
    expect(TOP_UP_BELOW_WEEKS).toBeLessThanOrEqual(WEEKS_AHEAD);
  });
});

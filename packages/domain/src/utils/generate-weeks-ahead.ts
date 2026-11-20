import { DAYS_IN_WEEK, WEEKS_IN_BLOCK } from '../config.ts';
import type { GeneratedBlockWeek, GenerateWeeksAheadInput } from '../types.ts';
import { addDays } from './add-days.ts';
import { generateWeek } from './generate-week.ts';

/**
 * `weeks` consecutive weeks by rules only, starting at `weekInBlock` and `startsOn` of the input.
 * Each is `generateWeek` for its own date and week of the Block, so Deload and reps in reserve
 * follow the Block. Weeks of one Block share its Emphasis (the input's `emphasis` for the first
 * Block when given); the first week of a later Block gets the Emphasis the rules choose for its
 * month, as a new Block does today. Pure and deterministic. Stops at the first week the library
 * cannot fill and returns the weeks before it, so a gap is never left in the middle.
 */
export function generateWeeksAhead(input: GenerateWeeksAheadInput): GeneratedBlockWeek[] {
  const { weeks, emphasis: firstEmphasis, ...base } = input;
  const result: GeneratedBlockWeek[] = [];
  let emphasis = firstEmphasis;
  for (let index = 0; index < weeks; index += 1) {
    const weeksIntoBlocks = base.weekInBlock - 1 + index;
    const weekInBlock = (weeksIntoBlocks % WEEKS_IN_BLOCK) + 1;
    if (index > 0 && weekInBlock === 1) emphasis = undefined;
    const week = generateWeek({
      ...base,
      weekInBlock,
      startsOn: addDays(base.startsOn, index * DAYS_IN_WEEK),
      ...(emphasis === undefined ? {} : { emphasis }),
    });
    if (week === null) break;
    emphasis = week.emphasis;
    result.push({ blockOffset: Math.floor(weeksIntoBlocks / WEEKS_IN_BLOCK), week });
  }
  return result;
}

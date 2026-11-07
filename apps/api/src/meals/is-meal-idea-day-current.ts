import type { DayType } from '@stamina/domain';
import type { MealIdeaDayRow } from './types.ts';

/** Whether the stored ideas were made for this day type and these inputs (the hash). */
export function isMealIdeaDayCurrent(
  row: MealIdeaDayRow,
  dayType: DayType,
  inputsHash: string,
): boolean {
  return row.dayType === dayType && row.inputsHash === inputsHash;
}

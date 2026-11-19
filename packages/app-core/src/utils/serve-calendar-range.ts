import type { Calendar } from '@stamina/contracts';
import { addDays, daysBetween } from '@stamina/domain';

/**
 * The kept cells for `from` to `to` (`YYYY-MM-DD`, both included), or `undefined` when the cache
 * lacks any of those days (or nothing is kept), so the caller says it is offline instead of
 * showing a partly empty range as if it were rest days.
 */
export function serveCalendarRange(
  kept: Calendar | undefined,
  from: string,
  to: string,
): Calendar | undefined {
  if (kept === undefined || to < from) return undefined;
  const byDate = new Map(kept.cells.map((cell) => [cell.date, cell]));
  const cells = Array.from({ length: daysBetween(from, to) + 1 }, (_, offset) =>
    byDate.get(addDays(from, offset)),
  );
  return cells.every((cell) => cell !== undefined)
    ? { cells: cells as Calendar['cells'] }
    : undefined;
}

import { DEFAULT_SKELETON_LINES, MAX_SKELETON_LINES, SKELETON_LINE_WIDTHS } from '../config.ts';

/**
 * The widths of the placeholder lines for a skeleton of `count` lines: a whole number from one to
 * `MAX_SKELETON_LINES`, anything else (missing, zero, negative, fractional, huge) clamped or
 * defaulted, so a bad prop never draws nothing or a wall.
 */
export function linesFor(count: number | undefined): string[] {
  const wanted = Number.isFinite(count) ? Math.floor(count as number) : DEFAULT_SKELETON_LINES;
  const lines = Math.min(Math.max(wanted, 1), MAX_SKELETON_LINES);
  return Array.from(
    { length: lines },
    (_, index) => SKELETON_LINE_WIDTHS[index % SKELETON_LINE_WIDTHS.length]!,
  );
}

/** Keeps a slide index inside `0..count-1`; 0 when there are no slides. */
export function clampIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return Math.min(Math.max(Math.trunc(index), 0), count - 1);
}

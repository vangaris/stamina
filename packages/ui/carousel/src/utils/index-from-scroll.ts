import { clampIndex } from './clamp-index.ts';

/** The slide nearest to a scroll position, given the distance between two slides' starts. */
export function indexFromScroll(scrollLeft: number, slideStep: number, count: number): number {
  if (slideStep <= 0) return 0;
  return clampIndex(Math.round(scrollLeft / slideStep), count);
}

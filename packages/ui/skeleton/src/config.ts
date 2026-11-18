/** How many placeholder lines a skeleton draws unless told otherwise. */
export const DEFAULT_SKELETON_LINES = 3;

/** The most lines a skeleton draws: a placeholder, not a page. */
export const MAX_SKELETON_LINES = 8;

/** Widths of the lines in turn, so the block reads as text and not as a stack of bars. */
export const SKELETON_LINE_WIDTHS: readonly string[] = ['w-full', 'w-5/6', 'w-2/3'];

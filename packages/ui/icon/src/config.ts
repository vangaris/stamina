import { IconName } from './enums/icon-name.ts';

/** Every icon is drawn on this square grid. */
export const ICON_VIEW_BOX = '0 0 24 24';
export const ICON_STROKE_WIDTH = 2;
/** The size class an icon has unless the caller passes another through `size`. */
export const ICON_DEFAULT_SIZE_CLASS = 'size-6';

/**
 * The strokes of each icon on a 24 x 24 grid: outline only, no fill, drawn with the current text
 * colour, round caps and joins. One entry per `IconName`, so an icon cannot be added to the enum
 * without being drawn.
 */
export const ICON_PATHS: Readonly<Record<IconName, readonly string[]>> = {
  [IconName.Today]: [
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  ],
  [IconName.Calendar]: [
    'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
    'M4 10h16M8 3v4M16 3v4',
  ],
  [IconName.Session]: ['M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11'],
  [IconName.Meals]: ['M3 11h18v1a9 9 0 0 1-18 0v-1z', 'M9 21h6'],
  [IconName.Progress]: ['M5 20V10M12 20V4M19 20v-7'],
  [IconName.Advice]: [
    'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z',
    'M12 16v.01M9.8 9.6a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 1.9-2.2 3',
  ],
  [IconName.Close]: ['M6 6l12 12M18 6L6 18'],
  [IconName.Previous]: ['M15 6l-6 6 6 6'],
  [IconName.Next]: ['M9 6l6 6-6 6'],
};

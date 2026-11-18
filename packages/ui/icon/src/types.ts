import type { IconName } from './enums/icon-name.ts';

export interface IconProps {
  /** Which icon to draw. Icons are decoration: the control around one carries the accessible name. */
  name: IconName;
  /** A Tailwind size class, such as `size-4`. Replaces the default `size-6`. */
  size?: string;
}
